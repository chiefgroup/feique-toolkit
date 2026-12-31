# Vue 3 · Web V3 适配示例

适用于 Vue 3.5+（使用 `useId`）。只需安装 `@feique/toolkit`。宿主按 [接入指南](./README.md) 加载 SDK，传入 `sceneId`，在表单通过校验后调用组件 ref 的 `start(task)`。父级切换场景时用 `:key="sceneId"` 让旧实例卸载。

```vue
<script setup lang="ts">
import { onActivated, onBeforeUnmount, onDeactivated, onMounted, useId } from 'vue'
import { AliyunCaptchaController, type CaptchaTask } from '@feique/toolkit/captcha-v3'

const props = defineProps<{ sceneId: string }>()
const emit = defineEmits(['state-change', 'error', 'verification-failed'])
const id = `captcha-${useId().replace(/[^a-zA-Z0-9_-]/g, '-')}`
let controller: AliyunCaptchaController | undefined
let off: Array<() => void> = []

function attach() {
  if (controller) return
  const c = new AliyunCaptchaController({
    sceneId: props.sceneId,
    element: `#${id}`,
    button: `#${id}-trigger`,
  })
  controller = c
  off = [
    c.onStateChange((state) => emit('state-change', state)),
    c.onError((error) => emit('error', error)),
    c.onVerificationFailed((result) => emit('verification-failed', result)),
  ]
  c.reset()
}
function detach() {
  const previous = controller
  controller = undefined
  off.forEach((stop) => stop())
  off = []
  previous?.destroy()
}
onMounted(attach)
onActivated(attach)
onDeactivated(detach)
onBeforeUnmount(detach)
defineExpose({
  start: (task: CaptchaTask) => controller?.start(task) ?? false,
  reset: () => controller?.reset(),
  destroy: () => controller?.destroy(),
})
</script>

<template>
  <div>
    <div :id="id"></div>
    <button :id="`${id}-trigger`" type="button" hidden></button>
  </div>
</template>
```

`attach` 避免首次激活时重复初始化。若缓存的是业务页而不是此组件，确保停用时仍触发清理。`detach` 先解绑，不会转发最后一次 `idle`；需要重置父级按钮时显式恢复原有状态。若旧组件有禁用逻辑，禁用时拒绝 `start` 并销毁，重新启用待 DOM 就绪后再初始化。

任务实现见 [业务示例](./README.md)。不要在 `verification-failed` 里重置组件；参见 [特殊说明](./NOTES.md)。
