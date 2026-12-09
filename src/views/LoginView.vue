<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { SendOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '../store/auth.js'
const auth = useAuthStore()
const router = useRouter()
const mode = ref('login')
const register = computed(() => mode.value === 'register')
const error = ref('')
const form = reactive({ name: '', email: 'demo@example.com', password: 'demo123' })
async function submit() {
  error.value = ''
  try { await auth.login(form, register.value); await router.push('/') }
  catch (err) { error.value = err.message }
}
</script>
<template>
  <main class="login-page">
    <div class="login-card">
      <div class="telegram-logo"><SendOutlined /></div>
      <h1>Telegram</h1><p class="login-subtitle">Все важные разговоры — в одном месте.</p>
      <a-segmented v-model:value="mode" :options="[{ label: 'Вход', value: 'login' }, { label: 'Регистрация', value: 'register' }]" block class="login-tabs" @change="error = ''" />
      <a-form layout="vertical" :model="form" @finish="submit">
        <a-form-item v-if="register" label="Имя" name="name" :rules="[{ required: true, whitespace: true, message: 'Введите имя' }]">
          <a-input v-model:value="form.name" size="large" placeholder="Как вас зовут?" :maxlength="60" autocomplete="name" />
        </a-form-item>
        <a-form-item label="Электронная почта" name="email" :rules="[{ required: true, type: 'email', message: 'Введите корректную почту' }]">
          <a-input v-model:value="form.email" size="large" placeholder="you@example.com" autocomplete="email" />
        </a-form-item>
        <a-form-item label="Пароль" name="password" :rules="[{ required: true, min: 6, message: 'Минимум 6 символов' }]">
          <a-input-password v-model:value="form.password" size="large" autocomplete="current-password" />
        </a-form-item>
        <a-alert v-if="error" :message="error" type="error" show-icon class="form-error" />
        <a-button type="primary" size="large" block html-type="submit" :loading="auth.loading">{{ register ? 'Создать аккаунт' : 'Войти' }}</a-button>
      </a-form>
      <p class="demo-hint">Демо: <b>demo@example.com</b> / <b>demo123</b></p>
      <span class="login-footer">Учебный проект · Vue 3</span>
    </div>
  </main>
</template>
