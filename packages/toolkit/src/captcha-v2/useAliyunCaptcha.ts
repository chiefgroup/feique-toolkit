import { nextTick, onScopeDispose, ref, shallowRef } from 'vue'
import type { Ref, ShallowRef } from 'vue'
import type { CaptchaConfig, CaptchaPlugin, CaptchaProps } from './types.js'

export interface AliyunCaptchaOptions {
  /** 各项目自己的场景配置（sceneId、prefix）。 */
  captcha: CaptchaConfig
  /** 微信插件实例，默认 requirePlugin('AliyunCaptcha')，可注入替身测试。 */
  plugin?: CaptchaPlugin
  /** 滑块样式，默认适配小程序弹窗。 */
  slideStyle?: { width: number; height: number }
}

export interface AliyunCaptchaController {
  loadCaptcha: Ref<boolean>
  pluginProps: ShallowRef<CaptchaProps | null>
  verificationFailure: ShallowRef<unknown>
  verify: () => Promise<string>
  cancel: () => void
}

interface PendingVerification {
  resolve: (value: string) => void
  reject: (reason: unknown) => void
}

/**
 * 阿里云无痕验证（微信小程序 V2 架构）hook。
 * 每个页面使用一个实例，并在模板中挂载对应的验证码插件节点。
 *
 * 与 Web 端 `@feique/toolkit/captcha-v3`（V3 架构）协议不同：微信小程序仅支持 V2，
 * 验证参数由 `success(verifyParam)` 交付，主动关闭由 `onClose(false)` 标识。
 */
export function useAliyunCaptcha(options: AliyunCaptchaOptions): AliyunCaptchaController {
  const config = options.captcha
  const loadCaptcha = ref(false)
  const pluginProps = shallowRef<CaptchaProps | null>(null)
  // 行为验证失败不代表本轮结束；保留原始结果供调用方观察，下一轮开始时清空。
  const verificationFailure = shallowRef<unknown>(null)
  let pending: PendingVerification | null = null
  let disposed = false

  function release(task: PendingVerification): boolean {
    // 旧回调只能结算自己的任务，不能卸载后续验证的节点。
    if (pending !== task) return false
    pending = null
    loadCaptcha.value = false
    pluginProps.value = null
    return true
  }

  function rejectTask(task: PendingVerification, reason: unknown): void {
    if (release(task)) task.reject(reason)
  }

  async function mount(task: PendingVerification): Promise<void> {
    loadCaptcha.value = false
    await nextTick()
    if (pending !== task) return
    pluginProps.value = {
      SceneId: config.sceneId,
      prefix: config.prefix,
      mode: 'popup',
      slideStyle: options.slideStyle ?? { width: 540, height: 60 },
      language: 'cn',
      region: 'cn',
      success(value) {
        if (release(task)) task.resolve(value)
      },
      fail(result) {
        if (pending !== task) return
        // 插件自行刷新或继续二次挑战，此时不能卸载节点或结算 Promise。
        verificationFailure.value = result
      },
      onClose(isVerify) {
        // 成功关闭不抢先取消任务，验证参数由 success 回调交付。
        if (!isVerify) rejectTask(task, new Error('验证已取消'))
      },
    }
    loadCaptcha.value = true
    // nextTick 只等待 Vue 更新，插件自身的就绪时序仍需在微信环境验收。
    await nextTick()
    if (pending !== task) return
    const plugin = options.plugin ?? requirePlugin('AliyunCaptcha')
    plugin.show()
  }

  async function verify(): Promise<string> {
    if (disposed) throw new Error('验证流程已销毁')
    if (pending !== null) throw new Error('验证正在进行')
    verificationFailure.value = null
    return new Promise<string>((resolve, reject) => {
      const task: PendingVerification = { resolve, reject }
      pending = task
      void mount(task).catch((reason: unknown) => rejectTask(task, reason))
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
