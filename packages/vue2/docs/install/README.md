# 默认插件 install · Vue 2 全局注册

适合项目在多个页面共用组件的场景。安装 `npm i @feique/vue2` 后，在应用入口、创建根实例之前注册：

```js
import Vue from 'vue'
import FeiqueVue2 from '@feique/vue2'

Vue.use(FeiqueVue2)
```

`FeiqueVue2` 是默认导出的插件对象，含 `install(Vue)` 和 `HelloWorld`。由 `Vue.use` 传入宿主构造器，无需业务参数，也不需要直接调用 `install`。

```html
<feique-hello-world name="小林"></feique-hello-world>
```

全局注册名为 `FeiqueHelloWorld`，以上标签显示 `Hello 小林`。仅单页使用可选 [局部导入](../HelloWorld/README.md)。另见 [特殊说明](./NOTES.md)。
