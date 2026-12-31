# HelloWorld · Vue 3 特殊说明

- 这是具名导出，不是默认插件。全局注册时显式给出名称，不依赖编译器是否生成 `HelloWorld.name`。如果本地有同名组件，可使用 `import { HelloWorld as WelcomeText } from '@feique/vue3'`。
- `@feique/vue3/dist/index.css` 从 `0.1.3` 起由 `exports` 明确开放。提示子路径未导出时先查锁文件中的已安装版本。不要从源码目录深层导入，也不要在纯 Node 脚本里直接执行 CSS。
- 样式是独立文件，不随组件 JS 自动注入。文本正常但样式缺失时，检查公共入口、CSS 构建及全局覆盖。预期颜色 `#409eff`、字重 `600`。
- 不传 `name` 时用默认值；空字符串不会回退。验收时改动绑定值确认视图更新，并检查两处实例互不影响。

[返回接入示例](./README.md)
