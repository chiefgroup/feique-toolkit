# feique-toolkit 骨架说明

> 飞雀项目复用功能或轮子工具包。pnpm workspace monorepo，一个仓库同时维护框架无关工具函数与 Vue 2 / Vue 3 两套组件。

## 1. 概览

- **设计目标**：沉淀飞雀项目的复用工具函数与组件，按 Vue 版本拆分独立包，互不污染。
- **包模型**：共享底座 `@feique/toolkit`（纯 TS）+ 两个框架包（`@feique/vue2`、`@feique/vue3`），三包独立发布、独立迭代。
- **关键原则**：不追求「一个函数/组件同时覆盖 Vue 2 和 Vue 3」，两套组件各自维护。

| 包                | 说明                            | 构建器                       | peer 依赖              |
| ----------------- | ------------------------------- | ---------------------------- | ---------------------- |
| `@feique/toolkit` | 共享函数、Web V3 与微信 V3 工具 | tsup                         | 仅微信 V3 入口需 Vue 3 |
| `@feique/vue2`    | Vue 2.6 组件与工具              | rollup + rollup-plugin-vue@5 | `vue@^2.6.14`          |
| `@feique/vue3`    | Vue 3.5 组件与工具              | vite lib mode + vue-tsc      | `vue@^3.5.0`           |

## 2. 目录结构

```text
feique-toolkit/
├── packages/
│   ├── toolkit/                 @feique/toolkit
│   │   ├── src/index.ts         统一出口（具名导出）
│   │   ├── src/clamp.ts         示例工具函数
│   │   ├── tests/clamp.test.ts  Vitest 测试
│   │   ├── tsup.config.ts       构建配置
│   │   ├── tsconfig.json        NodeNext 类型配置
│   │   └── package.json
│   ├── vue3/                    @feique/vue3
│   │   ├── src/index.ts         组件出口
│   │   ├── src/components/HelloWorld.vue
│   │   ├── env.d.ts             *.vue 模块声明
│   │   ├── vite.config.ts       库模式构建
│   │   ├── tsconfig.json        Bundler 类型配置
│   │   ├── tsconfig.build.json  类型产物生成配置
│   │   └── package.json
│   └── vue2/                    @feique/vue2
│       ├── src/index.js         组件出口 + install
│       ├── src/components/hello-world.vue
│       ├── types/index.d.ts     手写类型声明
│       ├── rollup.config.mjs    构建配置
│       ├── tsconfig.json        类型检查配置
│       └── package.json
├── pnpm-workspace.yaml          workspace 与构建脚本白名单
├── tsconfig.json                共享 TypeScript 基础配置
├── package.json                 根：私有聚合包 + 统一脚本
└── .github/workflows/ci.yml     CI 检查
```

## 3. 根 workspace 配置

### package.json（私有聚合包）

```json
{
  "name": "feique-toolkit",
  "private": true,
  "packageManager": "pnpm@12.29.0",
  "engines": { "node": "^24.11.0 || >=26.0.0" },
  "scripts": {
    "dev": "pnpm -r --parallel dev",
    "build": "pnpm -r build",
    "docs:check": "node scripts/check-package-docs.mjs",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "check": "pnpm typecheck && pnpm test && pnpm format:check"
  }
}
```

- 根包 `private: true`，不发布，仅作命令聚合。
- `pnpm -r <script>` 递归执行；对没有该 script 的包自动跳过（例如 vue2/vue3 暂无 test 脚本）。

### pnpm-workspace.yaml

```yaml
packages:
  - packages/*
allowBuilds:
  esbuild: true
  '@parcel/watcher': true
```

- `allowBuilds` 是 pnpm 12 的构建脚本白名单。`esbuild`（tsup/vite 依赖）与 `@parcel/watcher`（vue2 依赖链）必须放行，否则安装报 `ERR_PNPM_IGNORED_BUILDS`。

### tsconfig.json（共享基础）

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "exclude": ["node_modules", "dist", "packages/**/dist"]
}
```

各包 `extends` 本文件，仅覆盖 `module` / `moduleResolution` 等框架差异项。

## 4. @feique/toolkit（工具函数 + 无痕验证控制器）

构建产物：ESM（`dist/index.js`）、CommonJS（`dist/index.cjs`）、类型（`dist/index.d.ts` + `dist/index.d.cts`）。

### package.json 关键字段

```json
{
  "sideEffects": false,
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
      "require": { "types": "./dist/index.d.cts", "default": "./dist/index.cjs" }
    },
    "./captcha-v3": {
      "import": {
        "types": "./dist/captcha-v3/index.d.ts",
        "default": "./dist/captcha-v3/index.js"
      },
      "require": {
        "types": "./dist/captcha-v3/index.d.cts",
        "default": "./dist/captcha-v3/index.cjs"
      }
    },
    "./captcha-app-v3": {
      "import": {
        "types": "./dist/captcha-app-v3/index.d.ts",
        "default": "./dist/captcha-app-v3/index.js"
      },
      "require": {
        "types": "./dist/captcha-app-v3/index.d.cts",
        "default": "./dist/captcha-app-v3/index.cjs"
      }
    }
  }
}
```

### tsup.config.ts

```ts
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/captcha-v3/index.ts', 'src/captcha-app-v3/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  minify: false,
  target: 'es2020',
  outDir: 'dist',
  outExtension({ format }) {
    return { js: format === 'esm' ? '.js' : '.cjs' }
  },
})
```

### 约定

- 框架无关纯函数，具名导出，`src/index.ts` 统一出口。
- 相对导入用 `.js` 扩展名（NodeNext）：`export { clamp } from './clamp.js'`。
- `sideEffects: false`：模块顶层不得有副作用（不注册全局、不访问 `window`/`document`）。
- 新增函数补充 Vitest 测试。

### 阿里云无痕验证控制器（子路径 `@feique/toolkit/captcha-v3`）

框架无关的 SDK 生命周期管理器，针对历史「实例销毁过早导致二次挑战回调丢失」问题收敛治理逻辑。

```ts
import { AliyunCaptchaController } from '@feique/toolkit/captcha-v3'

const captcha = new AliyunCaptchaController({
  sceneId: 'xxx',
  element: '#captcha-el', // 页面预留渲染容器
  button: '#captcha-trigger', // SDK 专用按钮
})
captcha.reset() // DOM 和 SDK 就绪后预热，业务点击时再 start(task)
```

关键设计：

- **框架无关**：不依赖 Vue，仅用原生 `setTimeout`/`AbortController` 与回调式监听；Vue 2/3 组件只做薄封装。
- **依赖注入**：`initCaptcha` 默认取 `window.initAliyunCaptcha`，可注入 mock 单测；`element`/`button` 传入 selector 或带 id 的元素。
- **宿主加载 SDK**：官方要求动态引入 + 前置 + 间隔 >2s，控制器不负责加载 CDN，只调用已就绪的全局函数。

根治二次挑战丢失的规则：

| 规则                                                      | 作用                                |
| --------------------------------------------------------- | ----------------------------------- |
| `fail` 不销毁实例，进入 `retrying`                        | 保留 SDK 继续二次挑战的机会         |
| `getInstance` 交接新实例、退役旧实例（不 `destroy`）      | 不误销毁 reInitCaptcha 交付的新实例 |
| `generation` + `isCurrent` + `AbortSignal`                | 隔离过期回调，旧轮次不能提交业务    |
| 每轮单次提交（记录 param + Promise）                      | 防重且不阻断合法二次回调            |
| SDK `fail` 或交接新挑战实例时重新计满 60 秒，取消旧计时器 | 避免原截止时间打断二次挑战          |
| 重置、销毁、超时、SDK 异常时清理，`fail` 时不销毁         | 业务结果与 SDK 挑战分开处理         |

### 微信小程序无痕验证 hook（子路径 `@feique/toolkit/captcha-app-v3`）

针对使用 Vue 3 的 uni-app / uni-app x 微信小程序，走微信插件 V3 回调。Web 和微信按运行环境选入口，不按 Vue 版本选协议。自 0.1.4 起，微信端只导出 `./captcha-app-v3`，升级前应检查所有静态导入、动态导入和类型引用。

```ts
import { useAliyunCaptcha } from '@feique/toolkit/captcha-app-v3'

const captcha = useAliyunCaptcha({
  captcha: { sceneId: 'xxx' }, // 按宿主需要另传 captcha.prefix
  timeout: 10_000,
  verifyTimeout: 60_000,
})
// 在页面提交事件中 await captcha.verify()，再按业务契约提交参数。
```

- **Vue 3 Hook**：微信入口需要 Vue 3.2+，模板挂载 `<aliyun-captcha id="captcha-element" v-if="captcha.loadCaptcha.value" :props="captcha.pluginProps.value" />`。
- **微信 V3**：`success(verifyParam)` 交付参数，`fail` 保留节点并重置完整等待窗口，`onClose(true)` 等待成功参数但不续时，`onClose(false)` 取消。下次 `verify()` 重挂节点；业务结果不回传插件。
- **超时**：`timeout` 仅控制插件单次初始化请求（默认 10 秒）；`verifyTimeout` 从 `verify()` 开始计时（默认 60 秒）。超时、异常、取消、销毁或成功后均清理当前任务与计时器，忽略旧回调。业务在 `finally` 恢复提交状态。
- **各项目自配**：通过 `manifest.json`、`pages.json` 注册插件与组件，显式传入 `captcha.sceneId`，按需保留 `captcha.prefix`。可配置 `region`、`language`、`disableMaskClick` 和 `slideStyle`。见[接入指南](../packages/toolkit/docs/captcha-app-v3/README.md)。
- **构建**：`vue` 作为 optional peerDependency 与 external，主入口 Web 项目不安装 vue 也不受影响。

## 5. @feique/vue3（Vue 3.5 组件）

构建产物：ESM/CJS（`dist/index.js` / `dist/index.cjs`）、CSS（`dist/index.css`）、类型（`dist/index.d.ts` + 每个组件 `.vue.d.ts`）。

### package.json 关键字段

```json
{
  "sideEffects": ["*.css"],
  "types": "./dist/index.d.ts",
  "peerDependencies": { "vue": "^3.5.0" },
  "scripts": {
    "build": "vite build && pnpm build:types",
    "build:types": "vue-tsc -p tsconfig.build.json",
    "typecheck": "vue-tsc --noEmit -p tsconfig.json"
  }
}
```

### vite.config.ts

```ts
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: resolve(rootDir, 'src/index.ts'),
      name: 'FeiqueVue3',
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
      formats: ['es', 'cjs'],
      cssFileName: 'index',
    },
    rollupOptions: {
      external: ['vue'],
      output: { globals: { vue: 'Vue' } },
    },
    sourcemap: true,
  },
})
```

### 类型配置

- `tsconfig.json`：`moduleResolution: "Bundler"`、`jsx: "preserve"`，`include` 含 `src/**/*.vue` 与 `env.d.ts`。
- `tsconfig.build.json`：`extends ./tsconfig.json`，覆盖 `noEmit: false` + `declaration` + `emitDeclarationOnly` + `outDir: "dist"`，由 vue-tsc 生成类型产物。
- `env.d.ts`：声明 `*.vue` 模块为 `DefineComponent`，让 TS 识别 `.vue` 导入。

### 约定

- 组件用 `<script setup lang="ts">`，类型由 vue-tsc 自动生成，无需手写声明。
- 样式编译进 `dist/index.css`，消费方需手动 `import '@feique/vue3/dist/index.css'`。

## 6. @feique/vue2（Vue 2.6 组件）

构建产物：ESM/CJS（`dist/index.js` / `dist/index.cjs`）。类型为手写 `types/index.d.ts`（不经过构建）。

### package.json 关键字段

```json
{
  "sideEffects": ["*.css"],
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./types/index.d.ts",
  "peerDependencies": { "vue": "^2.6.14" },
  "scripts": {
    "build": "rollup -c",
    "typecheck": "tsc --noEmit -p tsconfig.json"
  }
}
```

### rollup.config.mjs

```js
import { nodeResolve } from '@rollup/plugin-node-resolve'
import esbuild from 'rollup-plugin-esbuild'
import vue from 'rollup-plugin-vue'

export default {
  input: 'src/index.js',
  external: ['vue'],
  output: [
    { file: 'dist/index.js', format: 'es', sourcemap: true },
    { file: 'dist/index.cjs', format: 'cjs', exports: 'named', sourcemap: true },
  ],
  plugins: [
    nodeResolve({ extensions: ['.js', '.vue'] }),
    vue({ css: true }),
    esbuild({ target: 'es2019', minify: false }),
  ],
}
```

- `rollup-plugin-vue@5` 负责 `.vue` 编译，依赖 `vue-template-compiler@2.6.14`（需与 `vue` 版本严格一致）。
- `css: true` 为**运行时样式注入**（组件 `beforeCreate` 动态插入 `<style>`），消费方无需 import CSS。
- `esbuild` 处理 JS/TS（为后续 TS 工具函数预留）。

### 类型声明 types/index.d.ts

```ts
import type { PluginFunction } from 'vue'

export interface HelloWorldProps {
  name?: string
}

export declare const HelloWorld: Record<string, unknown>

declare const _default: {
  install: PluginFunction<Record<string, never>>
  HelloWorld: typeof HelloWorld
}

export default _default
```

Vue 2.6 无 vue-tsc，类型需手写维护，新增组件时同步补充。

### 组件入口 src/index.js

```js
import HelloWorld from './components/hello-world.vue'

const components = [HelloWorld]

const install = function install(Vue) {
  if (install.installed) return
  install.installed = true
  components.forEach((component) => {
    Vue.component(component.name, component)
  })
}

export { HelloWorld }

export default { install, HelloWorld }
```

- 默认导出提供 `install`，支持 `Vue.use(FeiqueVue2)` 全局注册。
- 具名导出组件，支持按需 `Vue.component`。

### 约定

- 组件用 **JS options API**，避免 `<script lang="ts">` 的预处理复杂度（rollup-plugin-vue 处理 TS script 需额外 preprocess）。
- 新增组件后，在 `src/index.js` 的 `components` 数组注册，并同步 `types/index.d.ts`。

## 7. 构建与命令

| 命令                                | 用途                                     |
| ----------------------------------- | ---------------------------------------- |
| `pnpm dev`                          | 监听源码并重新构建（所有包）             |
| `pnpm build`                        | 构建所有包                               |
| `pnpm docs:check`                   | 构建后检查公开导出、文档和打包清单       |
| `pnpm typecheck`                    | 所有包类型检查                           |
| `pnpm test`                         | 运行测试（递归，自动跳过无测试脚本的包） |
| `pnpm check`                        | 类型 + 测试 + 格式一并检查               |
| `pnpm format` / `pnpm format:check` | 格式化 / 检查格式                        |

单包操作：

```bash
pnpm --filter @feique/toolkit build
pnpm --filter @feique/vue3 build
pnpm --filter @feique/vue2 build
```

## 8. 使用方式

```ts
// 工具函数（Vue 2/3 通用）
import { clamp } from '@feique/toolkit'

// Vue 3：需手动引入 CSS
import { HelloWorld } from '@feique/vue3'
import '@feique/vue3/dist/index.css'

// Vue 2：样式自动注入，支持 Vue.use 全局注册
import Vue from 'vue'
import FeiqueVue2, { HelloWorld } from '@feique/vue2'
Vue.use(FeiqueVue2)
```

## 9. 扩展指南

### 公开 API 文档约定（三个包通用）

从 `0.1.3` 开始，按安装版本交付文档。每个包把 `README.md`、`AGENTS.md`、`docs/**/*.md` 纳入 `files`。直接打包原文件，避免构建复制带来的过期副本。旧 `src/captcha-*/` 文档仅保留导航。消费项目直接读 `node_modules/@feique/<包名>/AGENTS.md`，无需将 Markdown 暴露为 JS 子路径。

1. 每个公开工具函数、组件或插件都建立自己的 `docs/<导出名>/`，大小写与导出一致。微信和 Web 的 V3 入口分别用 `captcha-app-v3` / `captcha-v3`，Vue 2 默认插件用 `install`。同名不同入口在 `scripts/check-package-docs.mjs` 的 `aliases` 指定不同目录。类型及实例方法在对应模块说明，不单独建目录。
2. `README.md` 写明适用环境、安装与实际导入路径、最小示例、参数或 props、返回值或事件、生命周期；`NOTES.md` 单独列出限制、异常、易错点和可复现验收步骤。必要时增加迁移指南和框架示例。配置只用占位符，禁止放入项目凭证、业务标识或真实验签参数。
3. 包级 `README.md` 和 `AGENTS.md` 各增加一行，使用反引号标注导出名（默认导出为 `default`），同一行链接 `./docs/<目录>/README.md` 与 `./docs/<目录>/NOTES.md`。只用包内相对路径；不依赖宿主自动扫描 `node_modules`。
4. 运行 `pnpm check && pnpm build && pnpm docs:check`。本地默认检查 pnpm 打包预览；传绝对输出目录时执行实际打包。CI 从构建后的 ESM 入口枚举运行时导出，对照打包清单检查双文档、索引及相对链接。CSS 仅检查文件，类型声明不作为运行时导出。人工复核示例和特殊说明是否与当前代码一致。
5. 仅给需要发布的包升版，纯文档变动也要升版才能随 npm 分发。合并后 master 的 CI 成功才会自动发布尚不存在的版本。

**新增工具函数（toolkit）**

1. 在 `src/` 新建 `xxx.ts`，具名导出纯函数。
2. 在 `src/index.ts` 用 `.js` 扩展名 re-export。
3. 在 `tests/` 添加 `xxx.test.ts`。

**新增 Vue 3 组件（vue3）**

1. 在 `src/components/` 新建 `Xxx.vue`（`<script setup lang="ts">`）。
2. 在 `src/index.ts` `export { default as Xxx } from './components/Xxx.vue'`。
3. 类型自动生成，无需手写。

**新增 Vue 2 组件（vue2）**

1. 在 `src/components/` 新建 `xxx.vue`（JS options API，写 `name`）。
2. 在 `src/index.js` 的 `components` 数组注册并具名导出。
3. 在 `types/index.d.ts` 补充类型声明。

## 10. 技术选型与已知问题

| 决策                        | 说明                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vue 2.6 用 rollup 而非 vite | `@vitejs/plugin-vue2` 依赖 2.7 的 `@vue/compiler-sfc`，无法编译 2.6；`rollup-plugin-vue@5` 是 2.6 官方标准方案                                                                              |
| typescript 锁定 5.9.3       | vue-tsc 3.4.5 不兼容 TS 7：`require('typescript/lib/tsc')` 报 `ERR_PACKAGE_PATH_NOT_EXPORTED`（TS 7 原生重写不再导出该子路径）；库锁 5.9.3，升 7 需等 vue-tsc 适配或 vue3 改用其他 dts 方案 |
| TS 大版本无需统一           | d.ts 向后兼容，消费方 TS 6（tenant）/ TS 7（miniapp）已验证可正常消费 toolkit 产物；库构建 TS 版本与消费方 TS 版本解耦                                                                      |
| `@parcel/watcher` 放行构建  | pnpm 12 默认拦截其构建脚本，否则 vue2 依赖链安装报错                                                                                                                                        |
| 环境版本告警                | 当前本机 node 22.23.4，`engines` 要求 `^24.11.0`，有非阻塞告警；`.nvmrc` 仍为 24.22.1，`nvm use` 后消除                                                                                     |
| vue2/vue3 暂无组件测试      | 后续分别用 `@vue/test-utils@1` / `@2` 补充                                                                                                                                                  |

## License

MIT
