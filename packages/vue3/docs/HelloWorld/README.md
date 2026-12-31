# HelloWorld · Vue 3 接入

安装 `npm i @feique/vue3`，宿主提供 `vue@^3.5.0`。在 `main.ts` 或公共样式入口引入一次：

```ts
import '@feique/vue3/dist/index.css'
```

在页面组件里局部使用：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { HelloWorld } from '@feique/vue3'

const displayName = ref('小林')
</script>

<template>
  <HelloWorld />
  <HelloWorld :name="displayName" />
</template>
```

`name?: string` 默认 `飞雀`，分别显示 `Hello 飞雀`、`Hello 小林`。根元素是 `span.feique-hello`。无自定义事件、插槽或 `v-model`。

如需全局使用，在已有的 `app.mount()` 之前执行以下代码，之后使用 `<FeiqueHelloWorld />`，无需重复局部注册：

```ts
import { HelloWorld } from '@feique/vue3'
app.component('FeiqueHelloWorld', HelloWorld)
```

[特殊说明与验收](./NOTES.md)
