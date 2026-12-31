/** 微信小程序 V3 插件：由宿主声明并加载，非 Web DOM 实例。 */
export interface CaptchaPlugin {
  show: () => void | Promise<void>
}

/** 各项目自己的验证码场景配置。 */
export interface CaptchaConfig {
  sceneId: string
  /** 按宿主插件配置透传；未配置时不生成此字段。 */
  prefix?: string
}

/** 微信插件节点的 props。 */
export interface CaptchaProps {
  SceneId: string
  prefix?: string
  mode: 'popup'
  success: (verifyParam: string) => void
  fail: (result: unknown) => void
  /** true 表示验证成功触发关闭，false 表示主动关闭等其他关闭场景。 */
  onClose: (isVerify: boolean) => void
  slideStyle: { width: number; height: number }
  language: string
  region: 'cn' | 'sgp'
  timeout: number
  disableMaskClick: boolean
}

declare global {
  /** 微信插件加载函数，仅声明当前实际使用的插件和方法。 */
  function requirePlugin(name: 'AliyunCaptcha'): CaptchaPlugin
}
