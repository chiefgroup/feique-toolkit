# @feique/vue2

在已有 Vue 2 项目中运行 `npm i @feique/vue2`。宿主提供 `vue@^2.6.14`，组件样式运行时注入。自动接入请从 `node_modules/@feique/vue2/` 读取 [AGENTS.md](./AGENTS.md)。

| 公开 API                   | 对接                                            | 特殊说明                                  |
| -------------------------- | ----------------------------------------------- | ----------------------------------------- |
| `HelloWorld`               | [局部注册与 props](./docs/HelloWorld/README.md) | [命名与样式](./docs/HelloWorld/NOTES.md)  |
| `default` (插件 `install`) | [全局注册](./docs/install/README.md)            | [重复安装与冲突](./docs/install/NOTES.md) |

```js
import { HelloWorld } from '@feique/vue2'
export default { components: { HelloWorld } }
```

在该组件的单文件模板中使用 `<HelloWorld name="飞雀" />`。如只需 Web V3 验证码，使用 `@feique/toolkit/captcha-v3`，无需安装本组件包。
