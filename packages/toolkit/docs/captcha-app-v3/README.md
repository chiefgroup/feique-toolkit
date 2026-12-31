# @feique/toolkit/captcha-app-v3

阿里云微信小程序 V3 插件的 Vue 3 Hook。自 `@feique/toolkit@0.1.4` 起，微信仅提供本入口，升级时须同步更新导入路径与类型名。原本从本地 Hook 默认导入并无参调用的项目，可在原文件保留薄适配层，显式传入宿主配置并转调本 Hook。

## 接入条件

- 安装 `npm i @feique/toolkit`。目标为 uni-app / uni-app x 微信小程序。使用支持 `onScopeDispose` 的 Vue 3.2+ 和微信的 `requirePlugin('AliyunCaptcha')`。仅有可选 peer 依赖不代表宿主编译器支持此入口。
- 在宿主完成 [manifest.json 与 pages.json 配置](./uniapp-config.md)，核对插件版本、授权和打包产物；真机验证原生节点时序。原生微信和 Vue 2 项目不能直接调用本 Hook；Web/H5 请用 `@feique/toolkit/captcha-v3`。
- 先阅读 [特殊说明](./NOTES.md)，特别是 `fail` 后保留节点、关闭回调和两种超时的区别。

## 使用示例

在页面 `setup` 中同步创建，每页一个实例。`api.login`、`showMessage` 是宿主方法，按原有请求头或请求体传入验签参数，不改变接口约定。

```ts
import { ref } from 'vue'
import { useAliyunCaptcha } from '@feique/toolkit/captcha-app-v3'

const captcha = useAliyunCaptcha({
  captcha: { sceneId: '你的微信场景ID' },
  region: 'cn',
  language: 'cn',
  timeout: 10_000, // 插件单次初始化请求
  verifyTimeout: 60_000, // Hook 等待期限，每次 fail 后重置
  disableMaskClick: false,
})
const submitting = ref(false)

async function onSubmit() {
  if (submitting.value) return
  submitting.value = true
  try {
    const riskData = await captcha.verify()
    await api.login({ captchaVerifyParam: riskData })
  } catch (error) {
    if (error instanceof Error && error.message === '验证已取消') return
    showMessage(
      error instanceof Error && error.message === '验证超时'
        ? '验证超时，请重试'
        : '验证或提交失败，请重试',
    )
  } finally {
    submitting.value = false
  }
}
```

```html
<aliyun-captcha
  id="captcha-element"
  v-if="captcha.loadCaptcha.value"
  :props="captcha.pluginProps.value"
/>
<button :disabled="submitting" @click="onSubmit">登录</button>
```

不要在 `setup` 顶层等待依赖模板挂载的验证流程。`verify()` 成功只表示获得验签参数，宿主仍需请求服务端验签，不将业务结果回传插件。

## useAliyunCaptcha(options)

入参类型 `AppCaptchaV3Options`。除 `captcha.sceneId` 外均可选。只有 `sceneId` 和 `prefix` 属于 `captcha`，其他选项放顶层。

| 参数               | 类型                                | 默认值与约束                                                                |
| ------------------ | ----------------------------------- | --------------------------------------------------------------------------- |
| `captcha.sceneId`  | `string`                            | 必填，微信场景 ID，传到插件的 `SceneId`                                     |
| `captcha.prefix`   | `string`                            | 仅在配置时透传；已有配置按宿主验证结果保留                                  |
| `region`           | `'cn' \| 'sgp'`                     | `cn`，必须与服务端验签地域一致                                              |
| `language`         | `string`                            | `cn`，按插件支持的语言代码填写                                              |
| `slideStyle`       | `{ width: number; height: number }` | 默认 `540 × 60` rpx；仅滑块有效，宽度至少 540 rpx                           |
| `disableMaskClick` | `boolean`                           | `false`；设为 `true` 禁止点击蒙层关闭                                       |
| `timeout`          | `number`                            | `10000` ms，插件单次初始化请求超时                                          |
| `verifyTimeout`    | `number`                            | `60000` ms，Hook 从 `verify()` 开始计时，收到 `fail` 后重新计时，不传给插件 |
| `plugin`           | `CaptchaPlugin`                     | 默认 `requirePlugin('AliyunCaptcha')`，测试可注入具有 `show()` 的替身       |

两个超时都以毫秒计。为防止计时器溢出，Hook 要求整数 `1` 至 `2147483647`，无效值在创建时抛出 `RangeError`。建议 `verifyTimeout` 留足初始化与用户操作时间。

## 返回值 AppCaptchaV3Controller

| 字段                  | 类型                               | 说明                                                   |
| --------------------- | ---------------------------------- | ------------------------------------------------------ |
| `loadCaptcha`         | `Ref<boolean>`                     | 驱动模板 `v-if`，每轮重新挂载                          |
| `pluginProps`         | `ShallowRef<CaptchaProps \| null>` | 绑定 `:props`，不要自行替换回调                        |
| `verificationFailure` | `ShallowRef<unknown>`              | 最近一次 `fail` 结果，下一轮清空                       |
| `verify`              | `() => Promise<string>`            | 成功返回验签参数；超时、取消、并发调用或插件异常时拒绝 |
| `cancel`              | `() => void`                       | 取消未完成的验证，可重复调用；不取消业务请求           |
