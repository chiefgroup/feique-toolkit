# feique-toolkit

飞雀项目复用功能或轮子工具包。pnpm workspace monorepo，包含框架无关工具函数与 Vue 2/3 组件。

## 包结构

| 包                | 说明                                    | 构建器                     | peer 依赖              |
| ----------------- | --------------------------------------- | -------------------------- | ---------------------- |
| `@feique/toolkit` | 共享工具 + Web V3 控制器 + 微信 V3 hook | tsup                       | 仅微信 V3 入口需 Vue 3 |
| `@feique/vue2`    | Vue 2.6 组件与工具                      | rollup + rollup-plugin-vue | `vue@^2.6.14`          |
| `@feique/vue3`    | Vue 3.5 组件与工具                      | vite lib mode + vue-tsc    | `vue@^3.5.0`           |

- `toolkit` 是共享底座，`vue2`/`vue3` 各自的组件与工具独立维护，不追求一个函数跨版本覆盖。
- 三个包独立发布、独立迭代。

## 随包接入文档

从 `0.1.3` 起，每个包都自带人读索引、Agent 指南及逐项接入与特殊说明，安装后不需要访问仓库。

| 包      | 使用索引                                     | Agent 入口                                |
| ------- | -------------------------------------------- | ----------------------------------------- |
| toolkit | [工具和验证码](./packages/toolkit/README.md) | [AGENTS.md](./packages/toolkit/AGENTS.md) |
| vue2    | [组件和注册插件](./packages/vue2/README.md)  | [AGENTS.md](./packages/vue2/AGENTS.md)    |
| vue3    | [组件和样式](./packages/vue3/README.md)      | [AGENTS.md](./packages/vue3/AGENTS.md)    |

给消费方 Agent 的示例指令：

> 读取 `node_modules/@feique/toolkit/AGENTS.md`，按本地版本的 Web V3 对接、特殊说明和迁移清单，替换现有验证码内部逻辑，保留业务接口并验证二次挑战。

文档直接从各包 `docs/` 发布。新增公开导出须有独立的 `README.md` 和 `NOTES.md`；更新两个包级索引，构建后运行 `pnpm docs:check`。详见 [扩展指南](./docs/ARCHITECTURE.md#9-扩展指南)。

## 开发环境

使用 `.nvmrc` 指定的 Node.js 版本和 `package.json` 锁定的 pnpm 版本。
当前开发与验证环境为 Node.js 24.22.1、pnpm 12.29.0。

```bash
nvm use
npm install --global pnpm@12.29.0
pnpm install
```

## 常用命令

在仓库根执行：

| 命令                                | 用途                                     |
| ----------------------------------- | ---------------------------------------- |
| `pnpm dev`                          | 监听源码并重新构建（所有包）             |
| `pnpm build`                        | 构建所有包                               |
| `pnpm docs:check`                   | 构建后检查导出、文档、链接和打包清单     |
| `pnpm typecheck`                    | 所有包类型检查                           |
| `pnpm test`                         | 运行测试（递归，自动跳过无测试脚本的包） |
| `pnpm check`                        | 类型、测试、格式一并检查                 |
| `pnpm format` / `pnpm format:check` | 格式化 / 检查格式                        |

针对单个包：

```bash
pnpm --filter @feique/toolkit build
pnpm --filter @feique/vue3 build
pnpm --filter @feique/vue2 build
```

## 使用方式

### @feique/toolkit

```ts
import { clamp } from '@feique/toolkit'
clamp(5, 0, 10) // 5
```

阿里云无痕验证控制器（框架无关，仅浏览器环境）：

```ts
import { AliyunCaptchaController } from '@feique/toolkit/captcha-v3'

const captcha = new AliyunCaptchaController({
  sceneId: '你的场景ID',
  element: '#captcha-el',
  button: '#captcha-trigger', // SDK 专用隐藏按钮，不能与业务提交按钮共用
})
// DOM 及 SDK 就绪后预热，业务按钮点击时再调用 captcha.start(task)。
captcha.reset()
```

宿主需在 `index.html` 动态引入阿里云 CDN SDK 并配置 `window.AliyunCaptchaConfig`（region、prefix），控制器默认读取 `window.initAliyunCaptcha`。

微信小程序无痕验证（uni-app / uni-app x，微信 V3 插件，Vue 3.2+）：

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-app-v3'

const captcha = useAliyunCaptcha({
  captcha: { sceneId: 'xxx' }, // prefix 可选，按宿主需要保留
  timeout: 10_000, // 插件单次初始化请求
  verifyTimeout: 60_000, // 每次 fail 后重新计时
})
// 在页面提交事件中 await captcha.verify()，不要在 setup 顶层等待模板挂载。
```

从 0.1.4 起，微信仅保留上面的 V3 入口，升级时须同步更新导入路径。按[微信 V3 配置](./packages/toolkit/docs/captcha-app-v3/uniapp-config.md)声明 `manifest.json` 和 `pages.json`，并在模板挂载插件节点：

```html
<aliyun-captcha
  id="captcha-element"
  v-if="captcha.loadCaptcha.value"
  :props="captcha.pluginProps.value"
/>
```

### @feique/vue3

组件为 TS `<script setup>`，CSS 提取为独立文件，需手动引入样式。

```ts
import { HelloWorld } from '@feique/vue3'
import '@feique/vue3/dist/index.css'

// 在现有应用挂载前注册，或在页面中直接具名导入。
app.component('FeiqueHelloWorld', HelloWorld)
```

### @feique/vue2

组件为 JS options API，样式运行时自动注入，无需手动引入 CSS。支持 `Vue.use` 全局注册或具名导入。

```js
import Vue from 'vue'
import FeiqueVue2, { HelloWorld } from '@feique/vue2'

Vue.use(FeiqueVue2) // 全局注册，或
// Vue.component(HelloWorld.name, HelloWorld)
```

## 目录

```text
packages/
  toolkit/             @feique/toolkit，工具函数 + 无痕验证控制器（tsup）
  vue2/                @feique/vue2，Vue 2.6 组件与工具（rollup）
  vue3/                @feique/vue3，Vue 3.5 组件与工具（vite + vue-tsc）
tsconfig.json          共享 TypeScript 基础配置
pnpm-workspace.yaml    workspace 与构建脚本白名单
```

## 编写约定

- **toolkit**：框架无关纯 TS 函数，具名导出，`src/index.ts` 统一出口；相对导入用 `.js` 扩展名（NodeNext）。模块顶层无副作用，`sideEffects: false`。
  - `@feique/toolkit/captcha-v3` 为浏览器环境专用工具（依赖 DOM 与 `window.initAliyunCaptcha`），通过子路径导出，不进入主入口；SDK 由宿主加载，控制器仅调用已注入的初始化函数。
  - `@feique/toolkit/captcha-app-v3` 为微信小程序（uni-app x）专用 Vue 3 hook，依赖微信插件 `requirePlugin('AliyunCaptcha')`；`vue` 为可选 peer 依赖。
- **vue3**：组件用 `<script setup lang="ts">`，类型由 vue-tsc 自动生成，无需手写声明。
- **vue2**：组件用 JS options API（避免 `<script lang="ts">` 的预处理复杂度），类型声明手写在 `types/index.d.ts`。
- 构建目标 ES2020，不自动提供 polyfill。
- 新增组件/函数时补充行为与边界测试。

## License

MIT
