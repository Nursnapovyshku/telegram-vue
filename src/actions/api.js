const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function request(path, options = {}) {
  if (!BASE_URL || BASE_URL.includes('YOUR_PROJECT_ID')) throw new Error('Укажите адрес MockAPI в файле .env (VITE_API_URL)')
  const response = await fetch(BASE_URL + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (response.status === 404 && options.emptyOn404) return []
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(typeof data === 'string' ? data : 'Не удалось выполнить запрос')
  return data
}

const query = (params) => '?' + new URLSearchParams(params).toString()

export const usersApi = {
  async findBy(field, value) {
    const list = await request('/users' + query({ [field]: value }), { emptyOn404: true })
    return list.find((user) => user[field] === value) || null
  },
  create: (user) => request('/users', { method: 'POST', body: JSON.stringify(user) }),
}

export const chatsApi = {
  async list(userId) {
    const list = await request('/chats' + query({ userId }), { emptyOn404: true })
    return list.filter((chat) => String(chat.userId) === String(userId))
  },
  get: (id) => request(`/chats/${encodeURIComponent(id)}`),
  create: (chat) => request('/chats', { method: 'POST', body: JSON.stringify(chat) }),
  update: (id, chat) => request(`/chats/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(chat) }),
}
