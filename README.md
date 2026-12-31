# feique-toolkit

飞雀前端工具与组件库。通用函数和阿里云无痕验证都在 `@feique/toolkit`，Vue 组件按项目的 Vue 版本选包。三个包独立安装、独立发布。

## 工具与组件目录

| 包目录 · 跳转到用法                                   | 工具与组件 · 点击名称查看接入文档                                                                                                                                                                                                                                                                  |
| :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [**@feique/toolkit**](#feiquetoolkit)<br>工具与验证码 | [`clamp`](./packages/toolkit/docs/clamp/README.md) · 将数值限制在指定区间<br>[`AliyunCaptchaController`](./packages/toolkit/docs/captcha-v3/README.md) · Web / H5 无痕验证，不依赖 Vue<br>[`useAliyunCaptcha`](./packages/toolkit/docs/captcha-app-v3/README.md) · 微信小程序无痕验证，需 Vue 3.2+ |
| [**@feique/vue2**](#feiquevue2)<br>`vue@^2.6.14`      | [`HelloWorld`](./packages/vue2/docs/HelloWorld/README.md) · 问候示例组件，自动注入样式<br>[`default` 注册插件](./packages/vue2/docs/install/README.md) · 通过 `Vue.use()` 全局注册组件                                                                                                             |
| [**@feique/vue3**](#feiquevue3)<br>`vue@^3.5.0`       | [`HelloWorld`](./packages/vue3/docs/HelloWorld/README.md) · 问候示例组件，按需导入<br>[`dist/index.css`](./packages/vue3/docs/HelloWorld/NOTES.md) · 独立样式，需手动引入一次                                                                                                                      |

[随包文档与 Agent 指南](#随包文档与-agent-指南) · [本地开发](#本地开发) · [架构说明](./docs/ARCHITECTURE.md) · [MIT 许可](./LICENSE)

## @feique/toolkit

安装：`npm i @feique/toolkit`。主入口只导出 `clamp`，验证码按运行环境从子路径导入。

### clamp · 数值限幅

```ts
import { clamp } from '@feique/toolkit'

const progress = clamp(115, 0, 100) // 100
const offset = clamp(-3, 0, 20) // 0
```

区间内的值原样返回，不取整。动态上下限和异常输入见[数值边界说明](./packages/toolkit/docs/clamp/NOTES.md)。

### AliyunCaptchaController · Web / H5

原生 Web、Vue 2 和 Vue 3 都用这个入口，无需安装组件包。宿主配置 `window.AliyunCaptchaConfig`（`region`、`prefix`）并加载阿里云 SDK，等 DOM 和 `window.initAliyunCaptcha` 就绪后创建控制器。

```ts
import { AliyunCaptchaController } from '@feique/toolkit/captcha-v3'

const captcha = new AliyunCaptchaController({
  sceneId: '你的场景ID',
  element: '#captcha-el',
  button: '#captcha-trigger', // SDK 专用隐藏按钮，不能与业务提交按钮共用
})
captcha.reset() // 提前预热
```

提交时调用 `captcha.start(task)`，由业务接口完成服务端验签。页面卸载时调用 `captcha.destroy()`。

[完整示例](./packages/toolkit/docs/captcha-v3/README.md) · [Vue 2 接入](./packages/toolkit/docs/captcha-v3/vue2.md) · [Vue 3 接入](./packages/toolkit/docs/captcha-v3/vue3.md) · [存量迁移](./packages/toolkit/docs/captcha-v3/migration.md) · [二次挑战与取消](./packages/toolkit/docs/captcha-v3/NOTES.md)

### useAliyunCaptcha · 微信小程序

适用于 uni-app / uni-app x、Vue 3.2+ 和微信插件 `AliyunCaptcha`。从 `0.1.4` 起，微信端只提供 `captcha-app-v3`，升级时同步更新导入路径和类型名。

先按[插件配置](./packages/toolkit/docs/captcha-app-v3/uniapp-config.md)修改 `manifest.json` 和 `pages.json`，再在页面 `setup` 中创建实例：

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-app-v3'

const captcha = useAliyunCaptcha({
  captcha: { sceneId: '你的微信场景ID' },
  timeout: 10_000, // 插件单次初始化请求
  verifyTimeout: 60_000, // 每次 fail 后重新计时
})
```

在页面模板中挂载插件节点：

```html
<aliyun-captcha
  id="captcha-element"
  v-if="captcha.loadCaptcha.value"
  :props="captcha.pluginProps.value"
/>
```

在提交事件中调用 `await captcha.verify()`，将返回的参数交给服务端验签。不要在 `setup` 顶层等待验证。

[完整示例](./packages/toolkit/docs/captcha-app-v3/README.md) · [插件时序与超时](./packages/toolkit/docs/captcha-app-v3/NOTES.md) · [返回目录](#工具与组件目录)

## @feique/vue2

安装：`npm i @feique/vue2`。宿主提供 `vue@^2.6.14`，样式在运行时自动注入。以下两种注册方式任选其一。

### HelloWorld · 局部注册

```js
import { HelloWorld } from '@feique/vue2'

export default { components: { HelloWorld } }
```

在当前组件模板中使用 `<HelloWorld name="飞雀" />`。详见[组件命名与样式](./packages/vue2/docs/HelloWorld/NOTES.md)。

### 默认插件 · 全局注册

```js
import Vue from 'vue'
import FeiqueVue2 from '@feique/vue2'

Vue.use(FeiqueVue2)
```

插件按组件名注册，模板中使用 `<FeiqueHelloWorld name="飞雀" />`。`install` 是默认插件的方法，不是具名导出。

[重复安装与命名冲突](./packages/vue2/docs/install/NOTES.md) · [返回目录](#工具与组件目录)

## @feique/vue3

安装：`npm i @feique/vue3`。宿主提供 `vue@^3.5.0`。本包没有默认注册插件，组件按需导入，样式在应用中引入一次即可。

```vue
<script setup lang="ts">
import { HelloWorld } from '@feique/vue3'
import '@feique/vue3/dist/index.css'
</script>

<template>
  <HelloWorld name="飞雀" />
</template>
```

如需全局注册，在挂载前调用 `app.component('FeiqueHelloWorld', HelloWorld)`。

[组件参数](./packages/vue3/docs/HelloWorld/README.md) · [样式与注册](./packages/vue3/docs/HelloWorld/NOTES.md) · [返回目录](#工具与组件目录)

## 随包文档与 Agent 指南

从 `0.1.3` 起，各包都附带使用索引、Agent 指南和逐项文档。接入已有项目时，优先阅读 `node_modules/@feique/<包名>/` 下与安装版本一致的文档。

| 包                | 使用索引                                     | Agent 入口                                |
| ----------------- | -------------------------------------------- | ----------------------------------------- |
| `@feique/toolkit` | [工具与验证码](./packages/toolkit/README.md) | [AGENTS.md](./packages/toolkit/AGENTS.md) |
| `@feique/vue2`    | [组件与注册插件](./packages/vue2/README.md)  | [AGENTS.md](./packages/vue2/AGENTS.md)    |
| `@feique/vue3`    | [组件与样式](./packages/vue3/README.md)      | [AGENTS.md](./packages/vue3/AGENTS.md)    |

给 Agent 的示例指令：

> 读取 `node_modules/@feique/toolkit/AGENTS.md`，按本地版本的 Web V3 接入文档、特殊说明和迁移清单替换验证码内部逻辑，保留业务接口并验证二次挑战。

## 本地开发

仓库使用 pnpm workspace。按 `.nvmrc` 和根 `package.json` 指定的版本准备 Node.js 24.22.1 和 pnpm 12.29.0：

```bash
nvm use
npm install --global pnpm@12.29.0
pnpm install
```

### 常用命令

在仓库根目录执行：

| 命令                                  | 用途                                                          |
| ------------------------------------- | ------------------------------------------------------------- |
| `pnpm dev`                            | 并行运行各包提供的监听脚本                                    |
| `pnpm build`                          | 构建所有包                                                    |
| `pnpm --filter @feique/toolkit build` | 单独构建指定包，包名也可换成 `@feique/vue2` 或 `@feique/vue3` |
| `pnpm docs:check`                     | 构建后检查各包导出、文档、链接与打包清单                      |
| `pnpm typecheck`                      | 检查所有包的类型                                              |
| `pnpm test`                           | 运行测试，跳过未提供测试脚本的包                              |
| `pnpm check`                          | 依次检查类型、测试和格式                                      |
| `pnpm format` / `pnpm format:check`   | 格式化 / 检查格式                                             |

### 编写约定

- `packages/toolkit/`：用 tsup 构建。通用 TS 函数从 `src/index.ts` 具名导出，相对导入带 `.js` 扩展名。模块顶层无副作用，浏览器和微信专用逻辑保留独立入口。
- `packages/vue2/`：用 Rollup 和 rollup-plugin-vue 构建。组件使用 JS Options API，类型声明维护在 `types/index.d.ts`。
- `packages/vue3/`：用 Vite 库模式构建。组件使用 `<script setup lang="ts">`，由 vue-tsc 生成类型声明。
- 构建目标为 ES2020，不自动提供 polyfill。新增组件或函数时补充行为与边界测试。
- 新增公开导出时，在包内 `docs/` 补齐 `README.md` 和 `NOTES.md`，同步更新包内 `README.md`、`AGENTS.md` 和[首页目录](#工具与组件目录)，再运行 `pnpm build && pnpm docs:check`。

[仓库结构](./docs/ARCHITECTURE.md#2-目录结构) · [扩展指南](./docs/ARCHITECTURE.md#9-扩展指南) · [返回目录](#工具与组件目录)
