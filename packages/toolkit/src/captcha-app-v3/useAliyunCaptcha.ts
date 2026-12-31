import { nextTick, onScopeDispose, ref, shallowRef } from 'vue'
import type { Ref, ShallowRef } from 'vue'
import type { CaptchaConfig, CaptchaPlugin, CaptchaProps } from './types.js'

export interface AppCaptchaV3Options {
  /** 各项目自己的场景配置。 */
  captcha: CaptchaConfig
  /** 微信插件实例，默认 requirePlugin('AliyunCaptcha')，可注入替身测试。 */
  plugin?: CaptchaPlugin
  /** 滑块样式，默认 540 × 60 rpx。 */
  slideStyle?: CaptchaProps['slideStyle']
  /** 应与服务端验签地域一致，默认 cn。 */
  region?: CaptchaProps['region']
  /** 插件支持的语言代码，默认 cn。 */
  language?: string
  /** 插件单次初始化请求的超时，默认 10000 ms。 */
  timeout?: number
  /** 是否禁止点击蒙层关闭，默认 false。 */
  disableMaskClick?: boolean
  /** 从 verify 开始等待，每次 fail 后重新计时；默认 60000 ms，不传给插件。 */
  verifyTimeout?: number
}

/** 微信 V3 Hook 的返回对象，不是可 new 的 Web 控制器。 */
export interface AppCaptchaV3Controller {
  loadCaptcha: Ref<boolean>
  pluginProps: ShallowRef<CaptchaProps | null>
  verificationFailure: ShallowRef<unknown>
  verify: () => Promise<string>
  cancel: () => void
}

interface PendingVerification {
  resolve: (value: string) => void
  reject: (reason: unknown) => void
  timer?: ReturnType<typeof setTimeout>
}

/**
 * 微信小程序 V3 插件的 Vue 3 Hook。每页一个实例，模板挂载对应插件节点。
 * success 交付验签参数；fail 保留节点等待后续挑战；onClose(false) 取消。
 * Web/H5 的 V3 DOM 控制器请从 @feique/toolkit/captcha-v3 引入。
 */
export function useAliyunCaptcha(options: AppCaptchaV3Options): AppCaptchaV3Controller {
  const { captcha: config, timeout = 10_000, verifyTimeout = 60_000 } = options
  for (const [name, ms] of Object.entries({ timeout, verifyTimeout })) {
    if (!Number.isInteger(ms) || ms < 1 || ms > 2_147_483_647) {
      throw new RangeError(`${name} 必须是 1 到 2147483647 之间的整数（毫秒）`)
    }
  }
  const loadCaptcha = ref(false)
  const pluginProps = shallowRef<CaptchaProps | null>(null)
  const verificationFailure = shallowRef<unknown>(null)
  let pending: PendingVerification | null = null
  let disposed = false

  function release(task: PendingVerification): boolean {
    // 旧回调只能结算自己的任务，不能卸载后续验证的节点。
    if (pending !== task) return false
    clearTimeout(task.timer)
    pending = null
    loadCaptcha.value = false
    pluginProps.value = null
    return true
  }

  function rejectTask(task: PendingVerification, reason: unknown): void {
    if (release(task)) task.reject(reason)
  }

  function restartTimeout(task: PendingVerification): void {
    if (task.timer !== undefined) clearTimeout(task.timer)
    task.timer = setTimeout(() => rejectTask(task, new Error('验证超时')), verifyTimeout)
  }

  async function mount(task: PendingVerification): Promise<void> {
    loadCaptcha.value = false
    await nextTick()
    if (pending !== task) return
    pluginProps.value = {
      SceneId: config.sceneId,
      ...(config.prefix !== undefined && { prefix: config.prefix }),
      mode: 'popup',
      slideStyle: options.slideStyle ?? { width: 540, height: 60 },
      language: options.language ?? 'cn',
      region: options.region ?? 'cn',
      timeout,
      disableMaskClick: options.disableMaskClick ?? false,
      success(value) {
        if (release(task)) task.resolve(value)
      },
      fail(result) {
        if (pending !== task) return
        // 后续挑战可能复用本节点，也可能不再有回调。保留节点并重置等待期限。
        restartTimeout(task)
        verificationFailure.value = result
      },
      onClose(isVerify) {
        // 成功关闭不抢先取消任务，也不延长等待 success 的期限。
        if (!isVerify) rejectTask(task, new Error('验证已取消'))
      },
    }
    if (pending !== task) return
    loadCaptcha.value = true
    // nextTick 只等待 Vue 更新，插件自身的就绪时序仍需在微信环境验收。
    await nextTick()
    if (pending !== task) return
    const plugin = options.plugin ?? requirePlugin('AliyunCaptcha')
    await plugin.show()
  }

  async function verify(): Promise<string> {
    if (disposed) throw new Error('验证流程已销毁')
    if (pending !== null) throw new Error('验证正在进行')
    return new Promise<string>((resolve, reject) => {
      const task: PendingVerification = { resolve, reject }
      pending = task
      restartTimeout(task)
      verificationFailure.value = null
      if (pending === task) void mount(task).catch((reason: unknown) => rejectTask(task, reason))
    })
  }

  function cancel(): void {
    if (pending !== null) rejectTask(pending, new Error('验证已取消'))
  }

  onScopeDispose(() => {
    disposed = true
    cancel()
  })

  return { loadCaptcha, pluginProps, verificationFailure, verify, cancel }
}
