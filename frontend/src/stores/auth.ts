import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError, http } from '@/api/http'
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
  const sessionExpired = ref(false)
  const notice = ref<string | null>(null)

  if (typeof window !== 'undefined') {
    window.addEventListener('smartstock:unauthorized', () => {
      if (currentUser.value) {
        currentUser.value = null
        sessionExpired.value = true
        notice.value = 'Your session expired. Please sign in again.'
      }
    })
  }

  async function restoreSession() {
    if (!isInitializing.value) return
    try {
      currentUser.value = await http<User>('/auth/me')
    } catch (error) {
      currentUser.value = null
      if (!(error instanceof ApiError && error.status === 401)) {
        notice.value = 'Could not verify your session. Check your connection and sign in again.'
      }
    } finally {
      isInitializing.value = false
    }
  }

  async function login(email: string, password: string) {
    notice.value = null
    const response = await http<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    currentUser.value = response.user
    sessionExpired.value = false
  }

  async function register(input: RegisterInput) {
    notice.value = null
    const response = await http<{ user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    currentUser.value = response.user
    sessionExpired.value = false
  }

  async function logout() {
    try {
      await http<void>('/auth/logout', { method: 'POST' })
    } catch (error) {
      notice.value = error instanceof Error
        ? `Could not confirm logout with the server: ${error.message}`
        : 'Could not confirm logout with the server.'
    } finally {
      currentUser.value = null
      sessionExpired.value = false
    }
  }

  return { currentUser, isInitializing, sessionExpired, notice, restoreSession, login, register, logout }
})