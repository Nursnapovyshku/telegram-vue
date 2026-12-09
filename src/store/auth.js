import { defineStore } from 'pinia'
import { usersApi } from '../actions/api.js'
import { useChatsStore } from './chats.js'

const publicUser = ({ id, name, email }) => ({ id, name, email })

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: localStorage.getItem('token'), user: null, loading: false }),
  getters: { isAuth: (state) => Boolean(state.token) },
  actions: {
    async login(values, register = false) {
      this.loading = true
      try {
        const email = values.email.trim().toLowerCase()
        let user = await usersApi.findBy('email', email)
        if (register) {
          if (user) throw new Error('Эта почта уже зарегистрирована')
          user = await usersApi.create({ name: values.name.trim(), email, password: values.password })
          if (!user.token) throw new Error('Добавьте поле token (Faker: git.commitSha) в схему ресурса users на MockAPI')
          await useChatsStore().createStarterChats(user.id)
        } else if (!user || user.password !== values.password) {
          throw new Error('Неверная почта или пароль')
        }
        this.token = user.token
        this.user = publicUser(user)
        localStorage.setItem('token', user.token)
      } finally { this.loading = false }
    },
    async loadUser() {
      const user = await usersApi.findBy('token', this.token)
      if (!user) {
        this.logout()
        window.dispatchEvent(new Event('auth-expired'))
        throw new Error('Сессия недействительна, войдите снова')
      }
      this.user = publicUser(user)
    },
    logout() {
      this.token = null
      this.user = null
      localStorage.removeItem('token')
    },
  },
})
