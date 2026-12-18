# feique-toolkit

飞雀项目复用功能或轮子工具包。使用 TypeScript 编写，通过 tsup 输出 ESM、CommonJS 和类型声明。

当前为初始化骨架，尚未提供业务工具函数，也尚未发布到 npm。

## 开发环境

使用 `.nvmrc` 指定的 Node.js 版本和 `package.json` 中锁定的 pnpm 版本。
当前开发与验证环境为 Node.js 24.22.1、pnpm 12.29.0。

```bash
nvm use
npm install --global pnpm@12.29.0
pnpm install
```

## 常用命令

| 命令                | 用途                                      |
| ------------------- | ----------------------------------------- |
| `pnpm dev`          | 监听源码并重新构建                        |
| `pnpm build`        | 构建 ESM、CommonJS、类型声明和 source map |
| `pnpm typecheck`    | TypeScript 严格类型检查                   |
| `pnpm test`         | 运行测试，初始化阶段允许空测试集          |
| `pnpm test:watch`   | 监听模式运行测试                          |
| `pnpm format`       | 格式化项目文件                            |
| `pnpm format:check` | 检查格式                                  |
| `pnpm check`        | 检查类型、测试和格式                      |
| `pnpm pack`         | 自动构建并生成本地安装包                  |

## 目录

```text
src/index.ts          对外公开 API 的统一入口
src/                  按实际功能增加工具模块
tests/                工具函数的行为测试
tsup.config.ts        构建配置
tsconfig.json         TypeScript 配置
.github/workflows/    CI 检查
```

`pnpm-workspace.yaml` 仅用于配置依赖构建脚本白名单，目前允许 esbuild；项目仍是单包结构。

## 编写约定

- 优先编写框架无关的纯 TypeScript 函数，使用具名导出。
- 新增模块后，通过 `src/index.ts` 公开稳定 API。
- 使用 NodeNext 模块解析；相对导入或导出路径使用 `.js` 扩展名，例如 `export { example } from './example.js'`。
- `sideEffects: false` 要求模块顶层不产生副作用，避免注册全局行为或直接访问 `window`、`document`。
- 针对浏览器、Node.js 或框架专用 API，明确运行环境约束。
- 构建目标为 ES2020，不自动提供运行时 API polyfill。
- 工具函数新增时补充真实行为和边界测试。当前空测试集不代表已有测试覆盖。

## 构建与本地使用

`pnpm build` 生成以下入口：

| 使用方式           | JavaScript       | 类型声明           |
| ------------------ | ---------------- | ------------------ |
| ESM `import`       | `dist/index.js`  | `dist/index.d.ts`  |
| CommonJS `require` | `dist/index.cjs` | `dist/index.d.cts` |

使用 `pnpm pack` 生成安装包后，可在消费项目中运行：

```bash
pnpm add /absolute/path/to/feique-toolkit-0.1.0.tgz
```

消费项目通过包名 `feique-toolkit` 导入；不要依赖 `src` 或未公开的内部路径。
发布包包含 `dist`、`package.json`、README 和 LICENSE。

## 发布前检查

1. 执行 `pnpm check`。
2. 执行 `pnpm pack`，检查打包内容，并在消费项目验证导入与类型提示。
3. 确认发布渠道、包名可用性、账号权限和版本号后再发布。

CI 在推送到 `master` 或创建、更新目标为 `master` 的 PR 时执行安装、检查和打包，不自动发布。
支持手动触发；同一事件下的同一分支或 PR 有新运行时，会取消旧运行。
手动触发入口在包含此配置的工作流合并到默认分支后可用。
依赖版本及锁文件提交到仓库；升级构建工具时重新验证两种模块格式和类型声明。

## License

MIT
