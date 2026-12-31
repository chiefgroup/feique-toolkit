# @feique/toolkit/captcha-v2

阿里云无痕验证（微信小程序 V2 架构）Vue 3 hook，供 uni-app x 小程序项目复用。

## 适用场景

- 微信小程序（uni-app x），阿里云验证码 2.0 走微信插件接入。
- 本入口只处理微信插件 **V2** 协议。Web V3 请用 `@feique/toolkit/captcha-v3`。安装命令：`npm i @feique/toolkit`。
- 接入前阅读 [特殊说明](./NOTES.md)，特别是关闭回调和 `fail` 的处理。

## 前置配置

每个项目需先完成 `manifest.json` 与 `pages.json` 的插件声明，见 [uniapp-config.md](./uniapp-config.md)。

## 引入

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-v2'
```

依赖：包声明 `vue@^3.0.0` 为可选 peer，本入口实际需支持 `onScopeDispose` 的 Vue 3.2+，以及微信运行时 `requirePlugin('AliyunCaptcha')`。

## API

### useAliyunCaptcha(options)

| 参数         | 类型                                  | 必填 | 说明                                                                |
| ------------ | ------------------------------------- | ---- | ------------------------------------------------------------------- |
| `captcha`    | `{ sceneId: string; prefix: string }` | 是   | 各项目自己的场景配置                                                |
| `plugin`     | `{ show: () => void }`                | 否   | 微信插件实例，默认 `requirePlugin('AliyunCaptcha')`，可注入替身测试 |
| `slideStyle` | `{ width: number; height: number }`   | 否   | 滑块样式，默认 `{ width: 540, height: 60 }`                         |

返回 `AliyunCaptchaController`：

| 字段                  | 类型                               | 说明                       |
| --------------------- | ---------------------------------- | -------------------------- |
| `loadCaptcha`         | `Ref<boolean>`                     | 控制模板插件节点 `v-if`    |
| `pluginProps`         | `ShallowRef<CaptchaProps \| null>` | 绑定到插件节点 `:props`    |
| `verificationFailure` | `ShallowRef<unknown>`              | 行为验证失败结果（观察用） |
| `verify`              | `() => Promise<string>`            | 发起验证，resolve 验签参数 |
| `cancel`              | `() => void`                       | 取消当前验证               |

## 使用示例

在 Vue 3 `setup` 中调用。`api.login` 和 `showMessage` 为宿主已有方法，接口字段按实际约定替换。整个提交周期还应使用页面的 loading 锁防重。

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-v2'

const captcha = useAliyunCaptcha({
  captcha: { sceneId: '你的场景ID', prefix: '你的身份标' },
})

async function onSubmit() {
  try {
    const riskData = await captcha.verify()
    await api.login({ captchaVerifyParam: riskData })
  } catch (error) {
    if (error instanceof Error && error.message === '验证已取消') return
    showMessage('验证或提交失败，请重试')
  }
}
```

模板（挂载插件节点）：

```html
<aliyun-captcha v-if="captcha.loadCaptcha.value" :props="captcha.pluginProps.value" />
```

## 协议要点（V2）

- `success(verifyParam)`：验证通过，交付验签参数；业务用该参数请求服务端 `VerifyIntelligentCaptcha` 验签。
- `fail(result)`：行为验证失败，插件自行刷新继续二次挑战；hook 仅记录 `verificationFailure`，**不结算 Promise**。
- `onClose(isVerify)`：`true` 不结算任务，参数以 `success` 为准（可能稍后才到）；`false` 为主动关闭，reject `验证已取消`。

## 注意事项

- 每个页面使用一个实例。
- `verify()` 进行中重复调用会抛「验证正在进行」。
- 插件节点 `<aliyun-captcha>` 必须挂载在页面模板，`loadCaptcha` / `pluginProps` 由 hook 驱动。
