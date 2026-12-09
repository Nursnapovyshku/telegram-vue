<script setup>
import { computed } from 'vue'
const props = defineProps({ name: { type: String, default: '' }, color: { type: String, default: '#52a7dd' }, size: { type: Number, default: 48 } })
const initials = computed(() => props.name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase())
</script>
<template><a-avatar :size="size" :style="{ backgroundColor: color, flexShrink: 0, fontWeight: 600 }">{{ initials }}</a-avatar></template>
