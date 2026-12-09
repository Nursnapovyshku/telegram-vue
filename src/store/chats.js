import { defineStore } from 'pinia'
import { request } from '../actions/api.js'

export const useChatsStore = defineStore('chats', {
  state: () => ({ chats: [], messages: {}, search: '', filter: 'all', loading: false, sending: false, error: '' }),
  getters: {
    filteredChats: (state) => state.chats.filter((chat) =>
      chat.name.toLowerCase().includes(state.search.trim().toLowerCase()) &&
      (state.filter !== 'unread' || chat.unread > 0)),
    unreadCount: (state) => state.chats.reduce((sum, chat) => sum + chat.unread, 0),
  },
  actions: {
    async loadChats() {
      this.loading = true
      this.error = ''
      try { this.chats = await request('/chats') }
      catch (error) { this.error = error.message; throw error }
      finally { this.loading = false }
    },
    async loadMessages(id) {
      this.messages[id] = await request(`/chats/${encodeURIComponent(id)}/messages`)
      const chat = this.chats.find((item) => item.id === id)
      if (chat) chat.unread = 0
    },
    async sendMessage(id, text) {
      this.sending = true
      try {
        const result = await request(`/chats/${encodeURIComponent(id)}/messages`, { method: 'POST', body: JSON.stringify({ text }) })
        this.messages[id] = [...(this.messages[id] || []), ...result.messages]
        const chat = this.chats.find((item) => item.id === id)
        if (chat) {
          chat.lastMessage = result.messages.at(-1).text
          chat.updatedAt = result.messages.at(-1).createdAt
          this.chats = [chat, ...this.chats.filter((item) => item.id !== id)]
        }
      } finally { this.sending = false }
    },
  },
})
