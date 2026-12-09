<script setup>
import UserAvatar from './UserAvatar.vue'
import { useTime } from '../composables/useTime.js'
defineProps({ chat: { type: Object, required: true }, active: Boolean })
const { formatTime } = useTime()
</script>
<template>
  <router-link :to="`/chat/${chat.id}`" class="chat-item" :class="{ active }">
    <UserAvatar :name="chat.name" :color="chat.color" :size="52" />
    <div class="chat-item-body">
      <div class="chat-item-line"><strong>{{ chat.name }}</strong><time>{{ formatTime(chat.updatedAt) }}</time></div>
      <div class="chat-item-line"><span class="preview">{{ chat.lastMessage }}</span><span v-if="chat.unread" class="unread-badge">{{ chat.unread }}</span></div>
    </div>
  </router-link>
</template>
