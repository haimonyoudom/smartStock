import { defineStore } from 'pinia'
import { ref } from 'vue'
import { http } from '@/api/http'
import type { User } from '@/types'

export interface RegisterInput {
  businessName: string
  businessType: string
  name: string
  email: string
  password: string
}

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref<User | null>(null)
  const isInitializing = ref(true)

  async function restoreSession() {
    if (!isInitializing.value) return
    try {
      currentUser.value = await http<User>('/auth/me')
    } catch {
      currentUser.value = null
    } finally {
      isInitializing.value = false
    }
  }

  async function login(email: string, password: string) {
    const response = await http<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    currentUser.value = response.user
  }

  async function register(input: RegisterInput) {
    const response = await http<{ user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    currentUser.value = response.user
  }

  async function logout() {
    try {
      await http<void>('/auth/logout', { method: 'POST' })
    } finally {
      currentUser.value = null
    }
  }

  return { currentUser, isInitializing, restoreSession, login, register, logout }
})