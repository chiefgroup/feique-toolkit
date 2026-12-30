# @feique/toolkit/captcha-v3

阿里云无痕验证（Web/H5 V3 架构）框架无关控制器，供 Vue 2 / Vue 3 及原生 Web 项目复用。

## 适用场景

- Web / H5 页面，阿里云验证码 2.0 走 CDN 脚本接入，**V3** 协议。

## 前置：宿主加载 SDK

控制器不负责加载 CDN，宿主需在 `index.html` 中完成两步：

1. 声明全局配置（region、prefix）：

```html
<script>
  window.AliyunCaptchaConfig = { region: 'cn', prefix: '你的身份标' }
</script>
```

2. 动态引入 SDK（官方要求动态引入、前置、与验证请求间隔 >2s）：

```html
<script
  type="text/javascript"
  src="https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js"
></script>
```

## 引入

```ts
import { AliyunCaptchaController } from '@feique/toolkit/captcha-v3'
```

## API

### new AliyunCaptchaController(options)

| 参数            | 类型                    | 必填 | 说明                                            |
| --------------- | ----------------------- | ---- | ----------------------------------------------- |
| `sceneId`       | `string`                | 是   | 控制台场景 ID                                   |
| `element`       | `string \| HTMLElement` | 是   | SDK 渲染容器（selector 或带 id 元素）           |
| `button`        | `string \| HTMLElement` | 是   | 触发按钮（selector 或带 id 元素）               |
| `initCaptcha`   | `(opts) => void`        | 否   | 默认 `window.initAliyunCaptcha`，可注入替身测试 |
| `language`      | `'cn' \| 'tw' \| 'en'`  | 否   | 默认 `cn`                                       |
| `slideStyle`    | `{ width; height }`     | 否   | 默认 `{ width: 360, height: 40 }`               |
| `initTimeout`   | `number`                | 否   | 初始化超时，默认 15000ms                        |
| `verifyTimeout` | `number`                | 否   | 验证超时，默认 60000ms                          |
| `warmupDelay`   | `number`                | 否   | 预热延迟，默认 2100ms                           |

### 方法

| 方法          | 说明                              |
| ------------- | --------------------------------- |
| `start(task)` | 开启/继续验证周期，返回 `boolean` |
| `reset()`     | 取消旧任务并重建实例              |
| `destroy()`   | 取消旧任务并释放实例              |

### 监听

| 方法                   | 回调签名                        | 说明                 |
| ---------------------- | ------------------------------- | -------------------- |
| `onStateChange`        | `(state: CaptchaState) => void` | 返回取消订阅函数     |
| `onError`              | `(error: CaptchaError) => void` | 初始化/验证/业务异常 |
| `onVerificationFailed` | `(result: unknown) => void`     | 行为验证失败         |

### CaptchaTask

| 字段          | 类型                                              | 说明                   |
| ------------- | ------------------------------------------------- | ---------------------- |
| `key`         | `string`                                          | 业务动作标识           |
| `isCurrent`   | `() => boolean`                                   | 快照是否仍有效         |
| `verify`      | `(param, signal) => Promise<CaptchaVerifyResult>` | 业务请求，需传 signal  |
| `onBizResult` | `(bizResult: boolean) => void`                    | 可选，业务结果延迟通知 |

## 使用示例

```ts
import { AliyunCaptchaController } from '@feique/toolkit/captcha-v3'

const captcha = new AliyunCaptchaController({
  sceneId: '你的场景ID',
  element: '#captcha-el', // 页面预留 <div id="captcha-el">
  button: '#login-btn', // 触发按钮 <button id="login-btn">
})
captcha.onStateChange((state) => {
  /* 控制按钮 loading */
})
captcha.onError((error) => {
  /* 提示 */
})

captcha.start({
  key: 'login',
  isCurrent: () => true,
  verify: async (param) => {
    await api.login({ captchaVerifyParam: param })
    return { status: 'success' }
  },
})
```

## 协议要点（V3）

- `success(param)`：验证通过，透出验签参数，单向交付，**不回传结果给 SDK**。
- `fail(result)`：行为验证失败，SDK 自行刷新二次挑战；控制器进入 `retrying`，**不销毁实例**。
- 二次挑战由 SDK 内部管理，客户端不在 `fail` 时销毁实例或回传结果。
- 服务端用 `VerifyIntelligentCaptcha` 验签。

## 注意事项

- 仅浏览器环境，依赖 `window.initAliyunCaptcha` 与 DOM。
- 初始化与验证请求间隔 >2s（由 `warmupDelay` 默认 2100ms 处理）。
- `verifyTimeout` 从触发验证开始计时。SDK `fail` 或交付新的挑战实例时重新计满等待时间，重复交付同一实例不续时。超时后清理当前实例并进入 `error`，需用户主动重试。`0.1.1` 及之前版本存在旧计时器提前触发的问题。
- SDK `fail` 不销毁实例；主动重置、销毁、超时或 SDK 异常才清理实例。后端验签或业务失败结束本轮，由下一次 `start()` 重建。
- Vue 适配时先订阅事件，挂载后 `reset()` 可提前预热；控制器的 `idle` 对应未启用状态。禁用、缓存停用及卸载时调用 `destroy()`，恢复时重新预热。不要重复声明 `Window.initAliyunCaptcha`。
