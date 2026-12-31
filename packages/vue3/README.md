# @feique/vue3

在已有 Vue 3 项目中运行 `npm i @feique/vue3`，宿主提供 `vue@^3.5.0`。自动接入请从 `node_modules/@feique/vue3/` 读取 [AGENTS.md](./AGENTS.md)。

| 公开 API     | 对接                                        | 特殊说明                                 |
| ------------ | ------------------------------------------- | ---------------------------------------- |
| `HelloWorld` | [模板与 props](./docs/HelloWorld/README.md) | [样式与注册](./docs/HelloWorld/NOTES.md) |

```vue
<script setup lang="ts">
import { HelloWorld } from '@feique/vue3'
import '@feique/vue3/dist/index.css'
</script>

<template>
  <HelloWorld name="飞雀" />
</template>
```

样式只需引入一次。本包没有默认安装插件。Web V3 验证码在独立的 `@feique/toolkit/captcha-v3` 入口。
