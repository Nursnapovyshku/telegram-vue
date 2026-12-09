import { defineStore } from 'pinia'
import { chatsApi } from '../actions/api.js'
import { useAuthStore } from './auth.js'

const now = () => new Date().toISOString()
const newMessage = (text, outgoing) => ({ id: crypto.randomUUID(), text, outgoing, createdAt: now() })

const starterChats = [
  { name: 'Vue Assistant', color: '#4ba6df', status: 'Демо-бот · отвечает автоматически', kind: 'bot', unread: 1, lastMessage: 'Привет! Напиши мне, и я отвечу 👋' },
  { name: 'Алия', color: '#c48bd0', status: 'была недавно', kind: 'person', unread: 2, lastMessage: 'Как продвигается проект?' },
  { name: 'KBTU · Vue', color: '#70b699', status: 'Учебная группа', kind: 'group', unread: 0, lastMessage: 'Не забудьте загрузить проект в Git!' },
  { name: 'Данияр', color: '#e8ae68', status: 'был недавно', kind: 'person', unread: 0, lastMessage: 'Удачи на сдаче! 🚀' },
  { name: 'Избранное', color: '#729be0', status: 'Личные заметки', kind: 'saved', unread: 0, lastMessage: 'Здесь можно сохранять свои заметки' },
]

function botReply(text) {
  if (/привет|hello|салам/i.test(text)) return 'Привет! 👋 Я демо-бот. Могу поддержать разговор и проверить отправку сообщений.'
  if (/vue|проект/i.test(text)) return 'В проекте есть Vue 3, Router, Pinia и Ant Design Vue. Продолжай, всё получится! 🚀'
  return 'Сообщение получил! ✅ История сохраняется на MockAPI, можешь обновить страницу.'
}

export const useChatsStore = defineStore('chats', {
  state: () => ({ chats: [], messages: {}, search: '', filter: 'all', loading: false, sending: false, error: '' }),
  getters: {
    filteredChats: (state) => state.chats.filter((chat) =>
      chat.name.toLowerCase().includes(state.search.trim().toLowerCase()) &&
      (state.filter !== 'unread' || chat.unread > 0)),
    unreadCount: (state) => state.chats.reduce((sum, chat) => sum + chat.unread, 0),
  },
  actions: {
    async createStarterChats(userId) {
      for (const chat of starterChats) {
        await chatsApi.create({ ...chat, userId, updatedAt: now(), messages: [newMessage(chat.lastMessage, false)] })
      }
    },
    async loadChats() {
      const auth = useAuthStore()
      const list = await chatsApi.list(auth.user.id)
      this.chats = list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    async saveChat(chat) {
      const { id, ...data } = chat
      await chatsApi.update(id, { ...data, messages: this.messages[id] || chat.messages || [] })
    },
    async loadMessages(id) {
      const fresh = await chatsApi.get(id)
      this.messages[id] = fresh.messages || []
      const chat = this.chats.find((item) => item.id === id)
      if (chat && chat.unread) {
        chat.unread = 0
        await this.saveChat(chat)
      }
    },
    addMessage(id, message) {
      this.messages[id] = [...(this.messages[id] || []), message]
      const chat = this.chats.find((item) => item.id === id)
      if (!chat) return null
      chat.lastMessage = message.text
      chat.updatedAt = message.createdAt
      this.chats = [chat, ...this.chats.filter((item) => item.id !== id)]
      return chat
    },
    async sendMessage(id, text) {
      this.sending = true
      try {
        const chat = this.addMessage(id, newMessage(text, true))
        if (chat) await this.saveChat(chat)
        if (chat?.kind === 'bot') setTimeout(() => this.receiveMessage(id, botReply(text)), 1000)
      } finally { this.sending = false }
    },
    async receiveMessage(id, text) {
      const chat = this.addMessage(id, newMessage(text, false))
      if (chat) await this.saveChat(chat).catch(() => {})
    },
  },
})
