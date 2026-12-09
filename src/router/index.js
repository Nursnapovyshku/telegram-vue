import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '../store/auth.js'
import LoginView from '../views/LoginView.vue'
import ChatView from '../views/ChatView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', component: LoginView },
    { path: '/', component: ChatView, children: [{ path: 'chat/:id', component: () => import('../components/ChatWindow.vue') }] },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!auth.isAuth && to.path !== '/login') return '/login'
  if (auth.isAuth && to.path === '/login') return '/'
})
window.addEventListener('auth-expired', () => {
  const auth = useAuthStore()
  auth.token = null
  auth.user = null
  router.replace('/login')
})
export default router
