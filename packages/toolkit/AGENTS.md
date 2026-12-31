# @feique/toolkit · 接入指南

本文供消费项目按需读取。以宿主的开发、依赖审批和测试规范为准。不要修改 `node_modules`。先读同目录 `package.json` 的 version、exports、peerDependencies，再按实际场景选一行。路径均相对本文件。

| 目标                      | 对接文档                               | 必读特殊说明                           | 本地声明                     |
| ------------------------- | -------------------------------------- | -------------------------------------- | ---------------------------- |
| `clamp`                   | [限幅](./docs/clamp/README.md)         | [异常](./docs/clamp/NOTES.md)          | `dist/index.d.ts`            |
| `AliyunCaptchaController` | [Web V3](./docs/captcha-v3/README.md)  | [挑战时序](./docs/captcha-v3/NOTES.md) | `dist/captcha-v3/index.d.ts` |
| `useAliyunCaptcha`        | [微信 V2](./docs/captcha-v2/README.md) | [插件行为](./docs/captcha-v2/NOTES.md) | `dist/captcha-v2/index.d.ts` |

## 存量验证码接入顺序

1. 搜索 `initAliyunCaptcha`、`requirePlugin`、旧组件及实际请求调用点。根据运行端和回调协议选工具；若为 Web V2，不直接套微信 hook。不要按 Vue 版本猜协议。
2. Web 先读 [迁移清单](./docs/captcha-v3/migration.md) 和对应的 [Vue 2](./docs/captcha-v3/vue2.md) / [Vue 3](./docs/captcha-v3/vue3.md) 适配示例。微信先读 [配置说明](./docs/captcha-v2/uniapp-config.md)。沿用宿主配置，缺失时明确列出待补字段，不猜 ID，不记录凭据或验签参数。
3. 优先保留原组件对外方法、事件、接口字段、错误码语义及会话逻辑。用工具替换内部流程，不让旧代码和新工具同时控制一个实例。SDK `fail` 不是业务失败；不销毁、不自动重启、不发请求。
4. 先用替身验证首次成功、失败后继续挑战、重复回调、主动取消、切页和接口异常。Web 另测超时续期，微信另测节点挂载。遵守宿主限制，真实登录、短信和真机测试单独确认，报告中区分模拟结果与实测结果。
