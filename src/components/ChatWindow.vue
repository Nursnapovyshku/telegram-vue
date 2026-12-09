<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeftOutlined, SendOutlined } from '@ant-design/icons-vue'
import { useChatsStore } from '../store/chats.js'
import { useChat } from '../composables/useChat.js'
import { useTime } from '../composables/useTime.js'
import UserAvatar from './UserAvatar.vue'
import MessageBubble from './MessageBubble.vue'
const route = useRoute()
const chats = useChatsStore()
const { draft, send } = useChat()
const { formatDate } = useTime()
const chat = computed(() => chats.chats.find((item) => item.id === route.params.id))
const items = computed(() => chats.messages[route.params.id] || [])
const list = ref(null)
const error = ref('')
const loading = ref(false)
let requestVersion = 0
watch(() => route.params.id, async (id) => {
  const version = ++requestVersion
  draft.value = ''
  error.value = ''
  loading.value = true
  try { if (id) await chats.loadMessages(id) }
  catch (err) { if (version === requestVersion) error.value = err.message }
  finally { if (version === requestVersion) loading.value = false }
}, { immediate: true })
watch(() => [route.params.id, items.value.length, loading.value], async () => {
  await nextTick()
  if (list.value) list.value.scrollTop = list.value.scrollHeight
})
onBeforeUnmount(() => { requestVersion++ })
function submit() { send(route.params.id) }
</script>
<template>
  <header class="conversation-header">
    <router-link to="/" class="back-link" aria-label="Назад к чатам"><ArrowLeftOutlined /></router-link>
    <UserAvatar :name="chat?.name || 'Чат'" :color="chat?.color" :size="42" />
    <div><h2>{{ chat?.name || 'Чат' }}</h2><span>{{ chat?.status || 'Переписка' }}</span></div>
    <span v-if="chat?.kind === 'bot'" class="bot-label">бот</span>
  </header>
  <div ref="list" class="message-list" aria-live="polite">
    <a-spin v-if="loading" class="messages-spinner" />
    <a-alert v-else-if="error" :message="error" type="error" show-icon />
    <template v-else>
      <template v-for="(item, index) in items" :key="item.id">
        <div v-if="index === 0 || formatDate(item.createdAt) !== formatDate(items[index - 1].createdAt)" class="date-label">{{ formatDate(item.createdAt) }}</div>
        <MessageBubble :item="item" />
      </template>
      <a-empty v-if="!items.length" description="Напишите первое сообщение" />
    </template>
  </div>
  <form class="composer" @submit.prevent="submit">
    <a-textarea v-model:value="draft" placeholder="Написать сообщение…" aria-label="Сообщение" :auto-size="{ minRows: 1, maxRows: 4 }" :maxlength="2000" :disabled="loading || !!error || chats.sending" @keydown.enter.exact.prevent="submit" />
    <a-button type="primary" shape="circle" size="large" html-type="submit" aria-label="Отправить" :loading="chats.sending" :disabled="!draft.trim() || loading || !!error"><SendOutlined /></a-button>
  </form>
</template>
