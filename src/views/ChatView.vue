<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SearchOutlined, LogoutOutlined, SendOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '../store/auth.js'
import { useChatsStore } from '../store/chats.js'
import UserAvatar from '../components/UserAvatar.vue'
import ChatListItem from '../components/ChatListItem.vue'
const auth = useAuthStore()
const chats = useChatsStore()
const route = useRoute()
const router = useRouter()
async function load() {
  chats.loading = true
  chats.error = ''
  try { await auth.loadUser(); await chats.loadChats() }
  catch (error) { chats.error = error.message }
  finally { chats.loading = false }
}
onMounted(load)
async function logout() { await auth.logout(); chats.$reset(); router.replace('/login') }
</script>
<template>
  <main class="messenger" :class="{ 'has-chat': Boolean(route.params.id) }">
    <aside class="sidebar">
      <header class="sidebar-header"><div class="brand"><SendOutlined /><h1>Telegram</h1></div><a-button type="text" shape="circle" aria-label="Выйти" title="Выйти" @click="logout"><LogoutOutlined /></a-button></header>
      <div class="sidebar-tools">
        <a-input v-model:value="chats.search" placeholder="Поиск чатов" allow-clear size="large"><template #prefix><SearchOutlined /></template></a-input>
        <a-segmented v-model:value="chats.filter" block :options="[{ label: 'Все чаты', value: 'all' }, { label: `Непрочитанные ${chats.unreadCount || ''}`, value: 'unread' }]" />
      </div>
      <div class="chat-list">
        <div v-if="chats.loading" class="list-state"><a-spin /></div>
        <div v-else-if="chats.error" class="list-state"><a-alert :message="chats.error" type="error" /><a-button @click="load">Повторить</a-button></div>
        <template v-else><ChatListItem v-for="chat in chats.filteredChats" :key="chat.id" :chat="chat" :active="route.params.id === chat.id" /><a-empty v-if="!chats.filteredChats.length" description="Чаты не найдены" /></template>
      </div>
      <footer class="profile"><UserAvatar :name="auth.user?.name || 'Пользователь'" :size="36" color="#7b78d8" /><div><strong>{{ auth.user?.name }}</strong><small>В сети</small></div><span class="online-dot"></span></footer>
    </aside>
    <section class="conversation">
      <router-view v-if="route.params.id" />
      <div v-else class="welcome"><div class="welcome-icon"><SendOutlined /></div><h2>Начните разговор</h2><p>Выберите чат слева, чтобы написать сообщение</p><span class="welcome-label">Ваши сообщения всегда под рукой</span></div>
    </section>
  </main>
</template>
