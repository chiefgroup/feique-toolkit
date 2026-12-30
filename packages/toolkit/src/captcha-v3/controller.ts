import type {
  AliyunCaptchaInstance,
  AliyunCaptchaOptions,
  CaptchaError,
  CaptchaState,
  CaptchaTask,
  ErrorListener,
  InitCaptchaFn,
  StateListener,
  VerificationFailedListener,
} from './types.js'

interface VerificationTask {
  task: CaptchaTask
  controller: AbortController
  /** 每轮仅接受一次请求，相同参数的重复回调复用结果。 */
  request: { param: string; promise: Promise<void> } | undefined
}

type Timer = ReturnType<typeof setTimeout>

const DEFAULT_INIT_TIMEOUT = 15_000
const DEFAULT_VERIFY_TIMEOUT = 60_000
const DEFAULT_WARMUP_DELAY = 2100

function toSelector(target: string | HTMLElement): string {
  if (typeof target === 'string') return target
  if (target.id) return `#${target.id}`
  throw new Error('无痕验证元素缺少 id，无法生成 selector')
}

function resolveButton(target: string | HTMLElement): { click: () => void } | undefined {
  if (typeof target !== 'string') return target
  if (typeof document === 'undefined') return undefined
  return document.querySelector<HTMLElement>(target) ?? undefined
}

/**
 * 阿里云无痕验证控制器：框架无关地管理 SDK 实例生命周期与验证周期。
 *
 * - 仅浏览器环境可用，需宿主在页面动态引入阿里云 CDN SDK 并配置 `window.AliyunCaptchaConfig`。
 * - SDK 初始化函数通过 `initCaptcha` 注入，默认取 `window.initAliyunCaptcha`，便于测试替身。
 * - 核心职责：状态机、实例交接保护、任务上下文隔离、请求防重、超时恢复。
 */
export class AliyunCaptchaController {
  private readonly sceneId: string
  private readonly elementSelector: string
  private readonly buttonTarget: string | HTMLElement
  private readonly initCaptcha: InitCaptchaFn | undefined
  private readonly language: 'cn' | 'tw' | 'en'
  private readonly slideStyle: { width: number; height: number }
  private readonly initTimeoutMs: number
  private readonly verifyTimeoutMs: number
  private readonly warmupDelayMs: number

  private instance: AliyunCaptchaInstance | undefined
  private generation = 0
  private disposed = false
  private state: CaptchaState = 'idle'
  private activeTask: VerificationTask | undefined

  private initTimer: Timer | undefined
  private warmupTimer: Timer | undefined
  private verifyTimer: Timer | undefined
  private bizTimer: Timer | undefined

  private readonly destroyedInstances = new WeakSet<AliyunCaptchaInstance>()
  private readonly retiredInstances = new WeakSet<AliyunCaptchaInstance>()

  private readonly stateListeners = new Set<StateListener>()
  private readonly errorListeners = new Set<ErrorListener>()
  private readonly verificationFailedListeners = new Set<VerificationFailedListener>()

  constructor(options: AliyunCaptchaOptions) {
    this.sceneId = options.sceneId
    this.elementSelector = toSelector(options.element)
    this.buttonTarget = options.button
    this.initCaptcha = options.initCaptcha
    this.language = options.language ?? 'cn'
    this.slideStyle = options.slideStyle ?? { width: 360, height: 40 }
    this.initTimeoutMs = options.initTimeout ?? DEFAULT_INIT_TIMEOUT
    this.verifyTimeoutMs = options.verifyTimeout ?? DEFAULT_VERIFY_TIMEOUT
    this.warmupDelayMs = options.warmupDelay ?? DEFAULT_WARMUP_DELAY
  }

  get currentState(): CaptchaState {
    return this.state
  }

  /** 订阅状态变化，返回取消订阅函数。 */
  onStateChange(listener: StateListener): () => void {
    this.stateListeners.add(listener)
    return () => this.stateListeners.delete(listener)
  }

  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener)
    return () => this.errorListeners.delete(listener)
  }

  onVerificationFailed(listener: VerificationFailedListener): () => void {
    this.verificationFailedListeners.add(listener)
    return () => this.verificationFailedListeners.delete(listener)
  }

  /** 开启或继续一个验证周期；返回 false 表示当前不能接受任务。 */
  start(task: CaptchaTask): boolean {
    if (this.disposed || !task.isCurrent() || this.state === 'requesting') return false
    if (
      this.activeTask &&
      this.isCurrent(this.activeTask) &&
      this.activeTask.task.key === task.key &&
      (this.state === 'initializing' || this.state === 'verifying')
    ) {
      // 初始化或验证进行中防止双击；retrying 时再次点击则显式开启新周期。
      return true
    }
    if (this.activeTask || this.state === 'error' || this.state === 'idle') this.reset()
    this.activeTask = { task, controller: new AbortController(), request: undefined }
    if (this.state === 'ready') this.triggerVerification()
    return true
  }

  /** 取消旧任务并重新准备实例。 */
  reset(): void {
    this.destroy()
    if (!this.disposed) this.init()
  }

  /** 取消旧任务并释放实例，不自动重建。 */
  destroy(): void {
    this.generation += 1
    this.clearTimers()
    const previous = this.activeTask
    this.activeTask = undefined
    previous?.controller.abort()
    if (previous) previous.request = undefined
    this.destroyInstance()
    this.updateState('idle')
  }

  private isEnabled(): boolean {
    return !this.disposed
  }

  private isCurrent(entry: VerificationTask): boolean {
    return (
      this.isEnabled() &&
      this.activeTask === entry &&
      !entry.controller.signal.aborted &&
      entry.task.isCurrent()
    )
  }

  private updateState(value: CaptchaState): void {
    this.state = value
    for (const listener of this.stateListeners) listener(value)
  }

  private clearTimers(): void {
    if (this.initTimer !== undefined) clearTimeout(this.initTimer)
    if (this.warmupTimer !== undefined) clearTimeout(this.warmupTimer)
    if (this.verifyTimer !== undefined) clearTimeout(this.verifyTimer)
    if (this.bizTimer !== undefined) clearTimeout(this.bizTimer)
    this.initTimer = undefined
    this.warmupTimer = undefined
    this.verifyTimer = undefined
    this.bizTimer = undefined
  }

  private notifyBizResult(entry: VerificationTask, result: boolean): void {
    this.bizTimer = setTimeout(() => {
      this.bizTimer = undefined
      if (this.isCurrent(entry)) entry.task.onBizResult?.(result)
    }, 0)
  }

  private startWarmup(version: number): void {
    this.warmupTimer = setTimeout(() => {
      this.warmupTimer = undefined
      if (version !== this.generation || !this.isEnabled() || !this.instance) return
      this.updateState('ready')
      this.triggerVerification()
    }, this.warmupDelayMs)
  }

  private startInitTimeout(): void {
    this.initTimer = setTimeout(() => {
      this.initTimer = undefined
      this.handleError(new Error('无痕验证初始化超时，请重试'))
    }, this.initTimeoutMs)
  }

  private startVerificationTimeout(version: number): void {
    // fail 或新实例交接会在同一轮内续时，必须撤销上一次等待，不能只靠轮次隔离。
    if (this.verifyTimer !== undefined) clearTimeout(this.verifyTimer)
    this.verifyTimer = setTimeout(() => {
      this.verifyTimer = undefined
      if (
        version !== this.generation ||
        !this.isEnabled() ||
        (this.state !== 'verifying' && this.state !== 'retrying')
      )
        return
      this.handleError(new Error('安全验证等待超时'), '安全验证等待超时，请重新验证')
    }, this.verifyTimeoutMs)
  }

  private destroyInstance(target = this.instance): void {
    if (target === this.instance) this.instance = undefined
    if (!target || this.destroyedInstances.has(target) || this.retiredInstances.has(target)) return
    this.destroyedInstances.add(target)
    try {
      target.destroyCaptcha()
    } catch (error: unknown) {
      console.warn('无痕验证实例清理失败', error)
    }
  }

  private createError(cause: unknown, phase: CaptchaError['phase']): CaptchaError {
    return {
      phase,
      cause,
      message:
        phase === 'initialization'
          ? '安全验证初始化失败，请重试；如仍失败请刷新页面'
          : phase === 'verification'
            ? '安全验证发生异常，请重新验证；如仍失败请刷新页面'
            : '验证后的业务处理异常，请重试',
    }
  }

  private handleError(error: unknown, message?: string): void {
    // success 已接受后由业务处理器负责结果；迟到的 SDK 错误不能取消请求或回滚会话。
    if (this.state === 'requesting' || this.state === 'finished') return
    const detail = this.createError(
      error,
      this.state === 'initializing' ? 'initialization' : 'verification',
    )
    if (message) detail.message = message
    this.destroy()
    if (!this.isEnabled()) return
    this.updateState('error')
    for (const listener of this.errorListeners) listener(detail)
  }

  /** V3 success 参数原样交给业务，每个验证周期最多接受一次业务提交。 */
  private submitVerification(param: string): Promise<void> {
    const entry = this.activeTask
    if (!entry || !param || !this.isCurrent(entry)) return Promise.resolve()
    if (entry.request?.param === param) return entry.request.promise
    if (this.state !== 'verifying' && this.state !== 'retrying') return Promise.resolve()
    if (this.verifyTimer !== undefined) clearTimeout(this.verifyTimer)
    this.verifyTimer = undefined
    this.updateState('requesting')
    // 在微任务内调用业务处理器，先登记 Promise，隔离同步重入。
    const request = Promise.resolve()
      .then(() => {
        if (!this.isCurrent(entry)) return { status: 'request-failed' } as const
        return entry.task.verify(param, entry.controller.signal)
      })
      .then((result) => {
        if (!this.isCurrent(entry)) return
        // 包括后端 20001 在内的业务结果均结束本轮，不再反馈 SDK 触发滑图。
        this.updateState('finished')
        this.notifyBizResult(entry, result.status === 'success')
      })
      .catch((error: unknown) => {
        if (this.isCurrent(entry)) {
          this.updateState('finished')
          for (const listener of this.errorListeners) listener(this.createError(error, 'business'))
        }
      })
    entry.request = { param, promise: request }
    return request
  }

  private triggerVerification(): void {
    if (!this.activeTask || !this.isCurrent(this.activeTask) || !this.instance) return
    this.updateState('verifying')
    this.startVerificationTimeout(this.generation)
    const button = resolveButton(this.buttonTarget)
    if (!button) {
      this.handleError(new Error('无痕验证触发按钮未找到'))
      return
    }
    try {
      button.click()
    } catch (error: unknown) {
      this.handleError(error)
    }
  }

  private init(): void {
    if (!this.isEnabled()) return
    const version = this.generation
    this.updateState('initializing')
    const initFn =
      this.initCaptcha ?? (typeof window !== 'undefined' ? window.initAliyunCaptcha : undefined)
    if (typeof initFn !== 'function') {
      this.handleError(new Error('无痕验证加载失败，请刷新页面重试'))
      return
    }
    this.startInitTimeout()
    try {
      initFn({
        SceneId: this.sceneId,
        mode: 'popup',
        element: this.elementSelector,
        button: toSelector(this.buttonTarget),
        language: this.language,
        slideStyle: this.slideStyle,
        success: (param) => {
          if (version === this.generation && this.isEnabled()) void this.submitVerification(param)
        },
        fail: (result) => {
          const entry = this.activeTask
          if (
            version !== this.generation ||
            !entry ||
            !this.isCurrent(entry) ||
            (this.state !== 'verifying' && this.state !== 'retrying')
          )
            return
          // 保留 SDK 自行刷新/继续挑战的机会；失败本身不触发业务请求或自动重建。
          this.updateState('retrying')
          this.startVerificationTimeout(version)
          for (const listener of this.verificationFailedListeners) listener(result)
        },
        onClose: (reason) => {
          const entry = this.activeTask
          if (
            reason !== 'userDismiss' ||
            version !== this.generation ||
            !entry ||
            !this.isCurrent(entry) ||
            (this.state !== 'verifying' && this.state !== 'retrying')
          )
            return
          // 主动关闭使本轮失效；销毁留到下次 start，避开 SDK 关闭回调栈。
          entry.controller.abort()
          if (this.verifyTimer !== undefined) clearTimeout(this.verifyTimer)
          this.verifyTimer = undefined
          this.updateState('finished')
        },
        getInstance: (value) => {
          if (version !== this.generation || !this.isEnabled()) {
            this.destroyInstance(value)
            return
          }
          if (!value) {
            this.handleError(new Error('无痕验证实例创建失败'))
            return
          }
          if (this.destroyedInstances.has(value) || this.retiredInstances.has(value)) return
          if (this.instance) {
            if (this.instance === value) return
            // SDK 内部 reInitCaptcha 会交付新挑战实例，只退役旧对象，不销毁。
            this.retiredInstances.add(this.instance)
            this.instance = value
            if (this.state === 'verifying' || this.state === 'retrying') {
              this.startVerificationTimeout(version)
            }
            return
          }
          if (this.initTimer !== undefined) clearTimeout(this.initTimer)
          this.initTimer = undefined
          this.instance = value
          this.startWarmup(version)
        },
        onError: (error) => {
          if (version === this.generation && this.isEnabled()) this.handleError(error)
        },
      })
    } catch (error: unknown) {
      if (version === this.generation && this.isEnabled()) this.handleError(error)
    }
  }
}
