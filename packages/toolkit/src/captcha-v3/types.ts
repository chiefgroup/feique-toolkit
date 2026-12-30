/** 业务验证结果，页面明确区分验签失败、业务失败和请求失败。 */
export type CaptchaVerifyResult =
  | { status: 'success' }
  | { status: 'captcha-failed' }
  | { status: 'business-failed' }
  | { status: 'request-failed' }

/** 控制器生命周期状态。 */
export type CaptchaState =
  'idle' | 'initializing' | 'ready' | 'verifying' | 'requesting' | 'retrying' | 'finished' | 'error'

/** 异常阶段及原始原因；cause 仅用于排查，不直接展示。 */
export interface CaptchaError {
  phase: 'initialization' | 'verification' | 'business'
  cause: unknown
  message: string
}

/** 每次业务动作的任务契约，由调用方持有业务语义。 */
export interface CaptchaTask {
  /** 业务动作标识；相同标识防止进行中重复触发。 */
  key: string
  /** 验证账号、模式、会话等快照是否仍有效。 */
  isCurrent: () => boolean
  /** 执行业务请求；必须传递 signal 并在写入状态前检查取消与快照。 */
  verify: (param: string, signal: AbortSignal) => Promise<CaptchaVerifyResult>
  /** V3 success 后业务处理结束，由控制器延迟通知；不是 SDK 的回调。 */
  onBizResult?: (bizResult: boolean) => void
}

/** 阿里云无痕验证 SDK 实例。 */
export interface AliyunCaptchaInstance {
  destroyCaptcha: () => void
}

/** initAliyunCaptcha 入参（对齐官方 V3 架构）。 */
export interface InitCaptchaOptions {
  SceneId: string
  mode: 'popup'
  element: string
  button: string
  language: 'cn' | 'tw' | 'en'
  slideStyle: { width: number; height: number }
  success: (param: string) => void
  fail?: (result: unknown) => void
  onClose?: (reason: string) => void
  getInstance: (instance: AliyunCaptchaInstance) => void
  onError?: (error: unknown) => void
}

export type InitCaptchaFn = (options: InitCaptchaOptions) => void

/** 控制器构造参数。 */
export interface AliyunCaptchaOptions {
  /** 控制台场景 ID。 */
  sceneId: string
  /** SDK 渲染容器：selector 或带 id 的元素。 */
  element: string | HTMLElement
  /** 触发按钮：selector 或带 id 的元素。 */
  button: string | HTMLElement
  /** SDK 初始化函数，默认 window.initAliyunCaptcha，可注入替身用于测试。 */
  initCaptcha?: InitCaptchaFn
  language?: 'cn' | 'tw' | 'en'
  slideStyle?: { width: number; height: number }
  /** 初始化等待超时，默认 15000ms。 */
  initTimeout?: number
  /** 验证等待超时，默认 60000ms。 */
  verifyTimeout?: number
  /** 实例就绪到触发验证的预热延迟，默认 2100ms（官方要求初始化与验证间隔 >2s）。 */
  warmupDelay?: number
}

export type StateListener = (state: CaptchaState) => void
export type ErrorListener = (error: CaptchaError) => void
export type VerificationFailedListener = (result: unknown) => void

declare global {
  interface Window {
    /** 阿里云无痕验证 SDK 初始化函数，由宿主在 index.html 动态引入 CDN 后提供。 */
    initAliyunCaptcha?: InitCaptchaFn
  }
}
