import { defineStore } from 'pinia'
import { request } from '../actions/api.js'

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: localStorage.getItem('token'), user: null, loading: false }),
  getters: { isAuth: (state) => Boolean(state.token) },
  actions: {
    async login(values, register = false) {
      this.loading = true
      try {
        const result = await request(register ? '/register' : '/login', { method: 'POST', body: JSON.stringify(values) })
        this.token = result.token
        this.user = result.user
        localStorage.setItem('token', result.token)
      } finally { this.loading = false }
    },
    async loadUser() { this.user = await request('/me') },
    async logout() {
      try { await request('/logout', { method: 'POST' }) } catch { /* Clear local session even if offline. */ }
      this.token = null
      this.user = null
      localStorage.removeItem('token')
    },
  },
})
