# HelloWorld · Vue 2 特殊说明

- `components: { HelloWorld }` 中的键决定局部标签名；插件使用组件内部名称 `FeiqueHelloWorld`。若与项目现有组件冲突，改用 `components: { WelcomeText: HelloWorld }`。
- 默认值只在缺省或传入 `undefined` 时生效。空字符串不会回退。传入的是文本，不是 HTML 内容。
- 样式在运行时注入，若只有文本没有样式，检查页面是否限制动态 `style` 以及父级覆盖。不要引入 Vue 3 的 CSS 文件。
- 类型为手写声明，`HelloWorldProps` 可用于约束传参；不要依赖自动推断出全部模板错误。

验收：渲染默认及自定义名称，动态修改 `name`，检查文本更新和蓝色半粗体样式。若出现未知组件，先对照 [注册方式](./README.md) 核对模板名称。
