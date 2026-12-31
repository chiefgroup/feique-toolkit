# @feique/toolkit

安装：`npm i @feique/toolkit`。在已安装项目中，从 `node_modules/@feique/toolkit/` 读取下列相对路径。自动化迁移请先读 [AGENTS.md](./AGENTS.md)。

| 公开 API                  | 从哪里导入                       | 对接                                             | 特殊说明                                         |
| ------------------------- | -------------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| `clamp`                   | `@feique/toolkit`                | [数值限幅](./docs/clamp/README.md)               | [数值边界与异常](./docs/clamp/NOTES.md)          |
| `AliyunCaptchaController` | `@feique/toolkit/captcha-v3`     | [Web / H5](./docs/captcha-v3/README.md)          | [二次挑战与取消](./docs/captcha-v3/NOTES.md)     |
| `useAliyunCaptcha`        | `@feique/toolkit/captcha-app-v3` | [微信小程序 V3](./docs/captcha-app-v3/README.md) | [插件时序与故障](./docs/captcha-app-v3/NOTES.md) |

```ts
import { clamp } from '@feique/toolkit'

const percent = clamp(120, 0, 100) // 100
```

## 选哪个验证码工具？

- 页面有 `window.initAliyunCaptcha` 且使用 V3 回调：读 [存量迁移](./docs/captcha-v3/migration.md)，再选 [Vue 2](./docs/captcha-v3/vue2.md) 或 [Vue 3](./docs/captcha-v3/vue3.md)。SDK 由宿主加载，不依赖 Vue 组件包。
- 微信 V3 插件 `AliyunCaptcha` + Vue 3.2+：先完成 [uni-app 配置](./docs/captcha-app-v3/uniapp-config.md)。从 0.1.4 起仅使用 `captcha-app-v3`，升级前检查微信端导入路径与类型名。
- 两端均按 V3 回调接入，宿主负责服务端验签。验证码协议版本与 Vue 版本无关。

包声明的 Node 版本为 `^24.11.0 || >=26.0.0`。只使用根入口或 Web 控制器时，无需安装 Vue。文档是随包文件，不是 JS 导出；以本地 `package.json` 和相应入口的声明为准。
