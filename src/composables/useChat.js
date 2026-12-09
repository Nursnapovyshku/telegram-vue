import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { useChatsStore } from '../store/chats.js'

export function useChat() {
  const chats = useChatsStore()
  const draft = ref('')
  async function send(id) {
    const text = draft.value.trim()
    if (!text || chats.sending) return
    try { await chats.sendMessage(id, text); draft.value = '' }
    catch (error) { message.error(error.message) }
  }
  return { draft, send }
}
