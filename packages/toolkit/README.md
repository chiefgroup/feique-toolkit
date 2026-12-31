# @feique/toolkit

安装：`npm i @feique/toolkit`。在已安装项目中，从 `node_modules/@feique/toolkit/` 读取下列相对路径。自动化迁移请先读 [AGENTS.md](./AGENTS.md)。

| 公开 API                  | 从哪里导入                   | 对接                                      | 特殊说明                                     |
| ------------------------- | ---------------------------- | ----------------------------------------- | -------------------------------------------- |
| `clamp`                   | `@feique/toolkit`            | [数值限幅](./docs/clamp/README.md)        | [数值边界与异常](./docs/clamp/NOTES.md)      |
| `AliyunCaptchaController` | `@feique/toolkit/captcha-v3` | [Web / H5](./docs/captcha-v3/README.md)   | [二次挑战与取消](./docs/captcha-v3/NOTES.md) |
| `useAliyunCaptcha`        | `@feique/toolkit/captcha-v2` | [微信小程序](./docs/captcha-v2/README.md) | [插件时序与故障](./docs/captcha-v2/NOTES.md) |

```ts
import { clamp } from '@feique/toolkit'

const percent = clamp(120, 0, 100) // 100
```

## 选哪个验证码工具？

- 页面有 `window.initAliyunCaptcha` 且使用 V3 回调：读 [存量迁移](./docs/captcha-v3/migration.md)，再选 [Vue 2](./docs/captcha-v3/vue2.md) 或 [Vue 3](./docs/captcha-v3/vue3.md)。SDK 由宿主加载，不依赖 Vue 组件包。
- 微信插件 `AliyunCaptcha` + Vue 3：先完成 [uni-app 配置](./docs/captcha-v2/uniapp-config.md)。这个子路径需要 Vue 3，不是 Web V2 实现。
- V2 / V3 是验证码协议，不是 Vue 版本。两个入口都不替代服务端验签。

包声明的 Node 版本为 `^24.11.0 || >=26.0.0`。只使用根入口或 Web 控制器时，无需安装 Vue。文档是随包文件，不是 JS 导出；以本地 `package.json` 和相应入口的声明为准。
