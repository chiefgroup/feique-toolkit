# @feique/toolkit/captcha-v2

阿里云无痕验证（微信小程序 V2 架构）Vue 3 hook，供 uni-app x 小程序项目复用。

## 适用场景

- 微信小程序（uni-app x），阿里云验证码 2.0 走微信插件接入。
- 微信官方仅支持 **V2** 协议（区别于 Web 端 `@feique/toolkit/captcha` 的 V3）。

## 前置配置

每个项目需先完成 `manifest.json` 与 `pages.json` 的插件声明，见 [uniapp-config.md](./uniapp-config.md)。

## 引入

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-v2'
```

依赖：`vue`（`^3.0.0`，optional peer），微信运行时 `requirePlugin('AliyunCaptcha')`。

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

脚本：

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-v2'

const captcha = useAliyunCaptcha({
  captcha: { sceneId: '你的场景ID', prefix: '你的身份标' },
})

async function onSubmit() {
  const riskData = await captcha.verify() // 验签参数
  await api.login({ captchaVerifyParam: riskData })
}
```

模板（挂载插件节点）：

```html
<aliyun-captcha v-if="captcha.loadCaptcha.value" :props="captcha.pluginProps.value" />
```

## 协议要点（V2）

- `success(verifyParam)`：验证通过，交付验签参数；业务用该参数请求服务端 `VerifyIntelligentCaptcha` 验签。
- `fail(result)`：行为验证失败，插件自行刷新继续二次挑战；hook 仅记录 `verificationFailure`，**不结算 Promise**。
- `onClose(isVerify)`：`true` 为验证成功关闭（参数已由 success 交付）；`false` 为主动关闭，reject `验证已取消`。

## 注意事项

- 每个页面使用一个实例。
- `verify()` 进行中重复调用会抛「验证正在进行」。
- 插件节点 `<aliyun-captcha>` 必须挂载在页面模板，`loadCaptcha` / `pluginProps` 由 hook 驱动。
