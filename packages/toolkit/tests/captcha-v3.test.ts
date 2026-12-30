import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AliyunCaptchaController } from '../src/captcha-v3/controller.js'
import type {
  AliyunCaptchaInstance,
  CaptchaTask,
  CaptchaVerifyResult,
  InitCaptchaFn,
  InitCaptchaOptions,
} from '../src/captcha-v3/types.js'

interface MockSdk {
  initCaptcha: InitCaptchaFn
  options: InitCaptchaOptions | undefined
  deliverInstance: (instance: AliyunCaptchaInstance) => void
  success: (param: string) => void
  fail: (result: unknown) => void
  close: (reason: string) => void
  error: (error: unknown) => void
}

function createMockSdk(): MockSdk {
  let options: InitCaptchaOptions | undefined
  const initCaptcha: InitCaptchaFn = (opts) => {
    options = opts
  }
  return {
    initCaptcha,
    get options() {
      return options
    },
    deliverInstance(instance) {
      options?.getInstance(instance)
    },
    success(param) {
      options?.success(param)
    },
    fail(result) {
      options?.fail?.(result)
    },
    close(reason) {
      options?.onClose?.(reason)
    },
    error(error) {
      options?.onError?.(error)
    },
  }
}

function createInstance(): AliyunCaptchaInstance {
  return { destroyCaptcha: vi.fn() }
}

interface TaskHarness {
  task: CaptchaTask
  verify: ReturnType<typeof vi.fn>
  isCurrent: ReturnType<typeof vi.fn>
  onBizResult: ReturnType<typeof vi.fn>
}

function createTask(result: CaptchaVerifyResult = { status: 'success' }): TaskHarness {
  const verify = vi.fn(async () => result)
  const isCurrent = vi.fn(() => true)
  const onBizResult = vi.fn()
  const task: CaptchaTask = { key: 'login', isCurrent, verify, onBizResult }
  return { task, verify, isCurrent, onBizResult }
}

const element = { id: 'captcha-el' } as HTMLElement
const button = { id: 'captcha-btn', click: vi.fn() } as unknown as HTMLElement

function createController(
  sdk: MockSdk,
  options: Partial<ConstructorParameters<typeof AliyunCaptchaController>[0]> = {},
) {
  return new AliyunCaptchaController({
    sceneId: 'scene-1',
    element,
    button,
    initCaptcha: sdk.initCaptcha,
    warmupDelay: 0,
    ...options,
  })
}

/** 推进一次完整初始化到 verifying 阶段。 */
async function warmupToVerifying(
  sdk: MockSdk,
  controller: AliyunCaptchaController,
  harness: TaskHarness,
) {
  controller.start(harness.task)
  const instance = createInstance()
  sdk.deliverInstance(instance)
  await vi.advanceTimersByTimeAsync(0)
  return instance
}

describe('AliyunCaptchaController', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('start 后进入初始化并调用注入的 SDK', () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()

    expect(controller.start(harness.task)).toBe(true)
    expect(sdk.options).toBeDefined()
    expect(sdk.options?.SceneId).toBe('scene-1')
    expect(sdk.options?.element).toBe('#captcha-el')
    expect(sdk.options?.button).toBe('#captcha-btn')
    expect(controller.currentState).toBe('initializing')
  })

  it('实例就绪后预热并触发验证', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    controller.start(harness.task)
    sdk.deliverInstance(createInstance())
    await vi.advanceTimersByTimeAsync(0)

    expect(controller.currentState).toBe('verifying')
    expect(button.click).toHaveBeenCalledOnce()
  })

  it('success 参数原样交给业务并结束本轮', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    await warmupToVerifying(sdk, controller, harness)

    sdk.success('verify-param')
    await vi.advanceTimersByTimeAsync(0)

    expect(harness.verify).toHaveBeenCalledWith('verify-param', expect.any(AbortSignal))
    expect(controller.currentState).toBe('finished')
  })

  it('fail 不销毁实例，保留二次挑战机会', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    const instance = await warmupToVerifying(sdk, controller, harness)
    const onVerificationFailed = vi.fn()
    controller.onVerificationFailed(onVerificationFailed)

    sdk.fail({ code: 'fail' })

    expect(controller.currentState).toBe('retrying')
    expect(instance.destroyCaptcha).not.toHaveBeenCalled()
    expect(onVerificationFailed).toHaveBeenCalledWith({ code: 'fail' })
    expect(harness.verify).not.toHaveBeenCalled()
  })

  it('retrying 后 success 仍能提交业务（二次挑战通过）', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    await warmupToVerifying(sdk, controller, harness)

    sdk.fail({ code: 'fail' })
    expect(controller.currentState).toBe('retrying')

    sdk.success('second-param')
    await vi.advanceTimersByTimeAsync(0)
    expect(harness.verify).toHaveBeenCalledWith('second-param', expect.any(AbortSignal))
  })

  it('getInstance 交接新实例时不销毁旧实例', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    const first = await warmupToVerifying(sdk, controller, harness)

    const second = createInstance()
    sdk.deliverInstance(second)

    expect(first.destroyCaptcha).not.toHaveBeenCalled()
    // 新实例接管后，销毁周期只清理当前实例。
    controller.destroy()
    expect(second.destroyCaptcha).toHaveBeenCalled()
    expect(first.destroyCaptcha).not.toHaveBeenCalled()
  })

  it('每轮仅接受一次业务提交，重复 success 复用结果', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    await warmupToVerifying(sdk, controller, harness)

    sdk.success('same-param')
    sdk.success('same-param')
    await vi.advanceTimersByTimeAsync(0)

    expect(harness.verify).toHaveBeenCalledTimes(1)
  })

  it('fail 后按最后进展重新计时，跨过首次截止时间仍可完成挑战', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    const instance = await warmupToVerifying(sdk, controller, harness)

    await vi.advanceTimersByTimeAsync(50_000)
    sdk.fail({})
    await vi.advanceTimersByTimeAsync(59_999)
    expect(controller.currentState).toBe('retrying')
    expect(instance.destroyCaptcha).not.toHaveBeenCalled()
    expect(harness.verify).not.toHaveBeenCalled()

    sdk.success('challenge')
    await vi.advanceTimersByTimeAsync(1)
    expect(harness.verify).toHaveBeenCalledOnce()
    expect(harness.onBizResult).toHaveBeenCalledWith(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('交接后只保留最新截止时间，重复交付与迟到成功均不续期', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    const onError = vi.fn()
    controller.onError(onError)
    const first = await warmupToVerifying(sdk, controller, harness)
    const second = createInstance()
    await vi.advanceTimersByTimeAsync(50_000)
    sdk.deliverInstance(second)
    await vi.advanceTimersByTimeAsync(59_999)
    expect(controller.currentState).toBe('verifying')
    sdk.deliverInstance(second)
    sdk.deliverInstance(first)
    await vi.advanceTimersByTimeAsync(1)
    expect(onError).toHaveBeenCalledOnce()
    expect(controller.currentState).toBe('error')
    expect(first.destroyCaptcha).not.toHaveBeenCalled()
    expect(second.destroyCaptcha).toHaveBeenCalledOnce()
    sdk.success('late')
    await vi.advanceTimersByTimeAsync(0)
    expect(harness.verify).not.toHaveBeenCalled()
  })

  it.each(['destroy', 'userDismiss', 'success'])(
    '多次挑战后 %s 不残留验证计时器',
    async (action) => {
      const sdk = createMockSdk()
      const controller = createController(sdk)
      const harness = createTask()
      await warmupToVerifying(sdk, controller, harness)
      sdk.fail({})
      sdk.deliverInstance(createInstance())
      sdk.fail({})
      if (action === 'destroy') controller.destroy()
      if (action === 'userDismiss') sdk.close('userDismiss')
      if (action === 'success') sdk.success('accepted')
      await vi.advanceTimersByTimeAsync(1)
      expect(vi.getTimerCount()).toBe(0)
      expect(harness.verify).toHaveBeenCalledTimes(action === 'success' ? 1 : 0)
    },
  )

  it('验证等待超时后恢复错误并允许重试', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    const onError = vi.fn()
    controller.onError(onError)
    await warmupToVerifying(sdk, controller, harness)

    await vi.advanceTimersByTimeAsync(60_000)

    expect(controller.currentState).toBe('error')
    expect(onError).toHaveBeenCalledOnce()
  })

  it('reset 后旧轮次 success 回调不再提交业务', async () => {
    const sdk = createMockSdk()
    const controller = createController(sdk)
    const harness = createTask()
    const instance = await warmupToVerifying(sdk, controller, harness)

    const previous = sdk.options
    controller.reset()
    const next = createTask()
    await warmupToVerifying(sdk, controller, next)
    previous?.success('stale-param')
    await vi.advanceTimersByTimeAsync(0)

    expect(harness.verify).not.toHaveBeenCalled()
    expect(next.verify).not.toHaveBeenCalled()
    expect(instance.destroyCaptcha).toHaveBeenCalledOnce()
    expect(controller.currentState).toBe('verifying')
  })
})
