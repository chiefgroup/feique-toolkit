<template>
  <span class="feique-hello">Hello {{ name }}</span>
</template>

<script>
export default {
  name: 'FeiqueHelloWorld',
  props: {
    name: { type: String, default: '飞雀' },
  },
}
</script>

<style scoped>
.feique-hello {
  color: #409eff;
  font-weight: 600;
}
</style>
