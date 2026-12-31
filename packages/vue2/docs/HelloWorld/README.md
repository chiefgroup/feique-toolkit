# HelloWorld · Vue 2 局部注册

安装 `npm i @feique/vue2`，宿主提供 `vue@^2.6.14`。在需要显示问候语的单文件组件中注册：

```vue
<template>
  <section>
    <HelloWorld />
    <HelloWorld :name="displayName" />
  </section>
</template>

<script>
import { HelloWorld } from '@feique/vue2'

export default {
  components: { HelloWorld },
  data: () => ({ displayName: '小林' }),
}
</script>
```

唯一 prop `name?: string`，默认 `飞雀`。分别渲染 `Hello 飞雀`、`Hello 小林`。根节点是 `span.feique-hello`，没有自定义事件或插槽。无需手动导入 CSS。

[特殊说明](./NOTES.md) · [如需全局注册](../install/README.md)
