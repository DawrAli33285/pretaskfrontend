import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { request } from '../api/http'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || '')
  const email = ref(localStorage.getItem('email') || '')
  const isAuthenticated = computed(() => !!token.value)

  // mode: 'login' | 'register'
  async function authenticate(mode, credentials) {
    const data = await request(`/auth/${mode}`, { method: 'POST', body: credentials })
    token.value = data.token
    email.value = data.user.email
    localStorage.setItem('token', data.token)
    localStorage.setItem('email', data.user.email)
  }

  function logout() {
    token.value = ''
    email.value = ''
    localStorage.removeItem('token')
    localStorage.removeItem('email')
  }

  return { token, email, isAuthenticated, authenticate, logout }
})
