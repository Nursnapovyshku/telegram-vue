<script setup>
import { CheckOutlined } from '@ant-design/icons-vue'
import { useTime } from '../composables/useTime.js'
defineProps({ item: { type: Object, required: true } })
const { formatTime } = useTime()
</script>
<template>
  <div class="message-row" :class="{ outgoing: item.outgoing }">
    <div class="message-bubble"><div class="message-text">{{ item.text }}</div><div class="message-meta">{{ formatTime(item.createdAt) }} <CheckOutlined v-if="item.outgoing" /></div></div>
  </div>
</template>
