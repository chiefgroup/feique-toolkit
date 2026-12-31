# @feique/vue2 · 接入指南

先核对宿主为 Vue 2（peer `^2.6.14`）及本包 `package.json` 版本。依照宿主规范修改业务代码，不改 `node_modules`。入口声明见 `types/index.d.ts`。路径相对本文件。

| 目标                       | 对接文档                                | 必读特殊说明                             |
| -------------------------- | --------------------------------------- | ---------------------------------------- |
| `HelloWorld`               | [局部注册](./docs/HelloWorld/README.md) | [名称与样式](./docs/HelloWorld/NOTES.md) |
| `default` (插件 `install`) | [全局注册](./docs/install/README.md)    | [注册边界](./docs/install/NOTES.md)      |

优先沿用已有注册方式，新页面优先局部导入。全局注册前查找 `Vue.use`、`Vue.component` 与同名组件；不要额外加载 Vue 3 样式。验证默认名称、自定义名称及样式；如用插件，再检查全局标签是否能解析。Vue 版本与验证码协议无关。
