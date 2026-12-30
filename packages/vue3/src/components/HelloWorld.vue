<script setup lang="ts">
interface Props {
  name?: string
}

withDefaults(defineProps<Props>(), { name: '飞雀' })
</script>

<template>
  <span class="feique-hello">Hello {{ name }}</span>
</template>

<style scoped>
.feique-hello {
  color: #409eff;
  font-weight: 600;
}
</style>
