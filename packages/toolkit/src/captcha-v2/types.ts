/** 阿里云微信小程序插件 V2 接入契约。 */
export interface CaptchaPlugin {
  show: () => void
}

/** 各项目自己的验证码场景配置。 */
export interface CaptchaConfig {
  sceneId: string
  prefix: string
}

/** 微信插件节点的 props。 */
export interface CaptchaProps {
  SceneId: string
  prefix: string
  mode: 'popup'
  success: (verifyParam: string) => void
  fail: (result: unknown) => void
  /** true 表示验证成功触发关闭，false 表示主动关闭等其他关闭场景。 */
  onClose: (isVerify: boolean) => void
  slideStyle: { width: number; height: number }
  language: 'cn'
  region: 'cn'
}

declare global {
  /** 微信插件加载函数，仅声明当前实际使用的插件和方法。 */
  function requirePlugin(name: 'AliyunCaptcha'): CaptchaPlugin
}
