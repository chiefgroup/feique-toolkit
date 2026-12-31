# AliyunCaptchaController · Web V3 特殊说明

## 防止二次挑战丢失

`verifying → retrying → requesting → finished` 是一次可能的成功路径。`retrying` 仍在当前挑战内，`finished` 只代表本轮结束，不等于登录成功。

| 事件                 | 控制器行为                          | 宿主不能做什么                                                   |
| -------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| SDK `fail`           | 进入 `retrying`，继续等待           | 不调用 `destroy`、`reset` 或自动 `start`，不卸载 DOM，不提交业务 |
| SDK 交付新实例       | 退役旧实例并接管新实例              | 不直接调用旧实例的 `destroyCaptcha()`                            |
| SDK `success(param)` | 仅当前有效任务可提交一次            | 不在另一处重复发请求，不把服务端结果回传 SDK                     |
| `userDismiss`        | 在验证阶段取消任务，进入 `finished` | 不在关闭回调里立即重新弹出                                       |

初始化等待默认 15 秒，拿到首个实例后预热 2100ms。默认 60 秒验证超时从触发开始；验证期间 `fail` 或交接不同实例重新计满，同一实例的重复交付不续时。例：第 50 秒发生 `fail`，无新事件则约第 110 秒超时。请求阶段由业务 HTTP 客户端负责超时。

## 任务和状态

- `start()` 的布尔值不是验签结果。过期快照或 `requesting` 中返回 `false`。初始化或验证期间同一有效 `key` 的重复点击返回 `true` 但不会再提交。`retrying` 中再次 `start()` 会开启新一轮，避免用 watcher 自动重试。
- 当账号、模式或会话变化时，主动 `reset()` 或 `destroy()` 并更新快照。只让 `isCurrent()` 变为 `false` 并不会自动取消 HTTP 请求或恢复界面。请求透传 `signal`，写入会话或启动短信倒计时前再检查一次。
- `verify` 返回 `success`、`captcha-failed`、`business-failed` 或 `request-failed` 对应的状态对象。正常返回后异步通知 `onBizResult`，仅 `success` 为真；已取消或失效不通知。抛异常会走 `onError` 的 `business` 阶段，不保证有 `onBizResult`。不要只靠这一回调解除 loading。
- 初始化或验证异常进入 `error`，允许用户主动重试。显示 `error.message`，不要把 `cause`、原始参数、密码或身份凭证输出给用户。

## DOM 与生命周期

SDK 触发按钮需有唯一、适合 CSS 选择器的 id，使用原生 `type="button"`，不要禁用。控制器会调用它的 `click()`，不要把业务提交事件也绑在该按钮上。服务端渲染时只在客户端挂载后初始化。宿主需提供 DOM 与 `AbortController`。

缓存停用时销毁本轮，激活后恢复预热。`destroy()` 不清除订阅；丢弃控制器前执行订阅返回的解绑函数。节点替换或场景 ID 改变时重建控制器，不要继续持有旧 DOM。

[返回接入指南](./README.md) · [迁移与回归](./migration.md)
