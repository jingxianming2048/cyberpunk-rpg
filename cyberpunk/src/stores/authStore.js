import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { BACKEND } from '@/config.js'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('cyberpunk_token') || '')
  const user = ref(null)

  const isLoggedIn = computed(() => !!token.value)
  const username = computed(() => user.value?.username || '')

  function authHeaders() {
    return token.value
      ? { 'Authorization': `Bearer ${token.value}`, 'Content-Type': 'application/json' }
      : { 'Content-Type': 'application/json' }
  }

  async function login(username, password) {
    const resp = await fetch(`${BACKEND}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    })
    const data = await resp.json()
    if (!resp.ok) throw new Error(data.error || '登录失败')
    token.value = data.token
    user.value = data.user
    localStorage.setItem('cyberpunk_token', data.token)
    return data
  }

  async function register(username, password) {
    const resp = await fetch(`${BACKEND}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    })
    const data = await resp.json()
    if (!resp.ok) throw new Error(data.error || '注册失败')
    token.value = data.token
    user.value = data.user
    localStorage.setItem('cyberpunk_token', data.token)
    return data
  }

  async function logout() {
    try {
      await fetch(`${BACKEND}/api/auth/logout`, {
        method: 'POST',
        headers: authHeaders()
      })
    } catch (_) { /* ignore */ }
    token.value = ''
    user.value = null
    localStorage.removeItem('cyberpunk_token')
  }

  async function fetchMe() {
    if (!token.value) return
    try {
      const resp = await fetch(`${BACKEND}/api/auth/me`, {
        headers: authHeaders()
      })
      if (resp.ok) {
        const data = await resp.json()
        user.value = data.user
      } else {
        token.value = ''
        localStorage.removeItem('cyberpunk_token')
      }
    } catch (_) {
      // offline — keep current state
    }
  }

  return { token, user, isLoggedIn, username, authHeaders, login, register, logout, fetchMe }
})
