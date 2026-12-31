# Vue 2 · Web V3 适配示例

这是 Vue 2.6 的 Options API 示例，使用 Web **V3** DOM 控制器而不是微信插件 Hook。只需 `@feique/toolkit`，不依赖 `@feique/vue2`。先按 [接入指南](./README.md) 加载 SDK。父级传入唯一且符合 CSS 选择器规则的 `dom-id` 和业务 `scene-id`，两者任一变化时通过 `key` 重新挂载。

```vue
<template>
  <div>
    <div :id="domId"></div>
    <button :id="domId + '-trigger'" type="button" hidden></button>
  </div>
</template>

<script>
import { AliyunCaptchaController } from '@feique/toolkit/captcha-v3'

export default {
  props: {
    sceneId: { type: String, required: true },
    domId: { type: String, required: true },
  },
  mounted() {
    this.attach()
  },
  activated() {
    this.attach()
  },
  deactivated() {
    this.detach()
  },
  beforeDestroy() {
    this.detach()
  },
  methods: {
    attach() {
      if (this._captcha) return
      const c = new AliyunCaptchaController({
        sceneId: this.sceneId,
        element: '#' + this.domId,
        button: '#' + this.domId + '-trigger',
      })
      this._captcha = c
      this._offCaptcha = [
        c.onStateChange((state) => this.$emit('state-change', state)),
        c.onError((error) => this.$emit('error', error)),
        c.onVerificationFailed((result) => this.$emit('verification-failed', result)),
      ]
      c.reset()
    },
    detach() {
      if (!this._captcha) return
      this._offCaptcha.forEach((stop) => stop())
      this._offCaptcha = []
      this._captcha.destroy()
      this._captcha = null
    },
    start(task) {
      return this._captcha ? this._captcha.start(task) : false
    },
    reset() {
      if (this._captcha) this._captcha.reset()
    },
    destroy() {
      if (this._captcha) this._captcha.destroy()
    },
  },
}
</script>
```

父级在校验表单后调用 `this.$refs.captcha.start(task)`。`_captcha` 属于单个组件，不放在模块全局或响应式 `data` 中。停用时示例先解绑事件，父级如需恢复按钮状态请显式处理。旧构建链需要能解析包产物和子路径 `exports`，并提供 `AbortController`；不要改用深层 `dist` 路径绕过构建配置。

[迁移清单](./migration.md) · [特殊说明](./NOTES.md)
