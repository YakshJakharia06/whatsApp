import { create } from 'zustand'
import { authApi, messagesApi, usersApi } from '../api/endpoints'
import { getErrorMessage, getStoredToken, setStoredToken } from '../api/client'
import { connectSocket, disconnectSocket } from '../socket/socket'

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isCheckingAuth: true,
  authLoading: false,
  authError: '',

  clearError: () => set({ authError: '' }),

  checkAuth: async () => {
    if (!getStoredToken()) {
      set({ user: null, isAuthenticated: false, isCheckingAuth: false })
      return
    }
    set({ isCheckingAuth: true })
    try {
      const { user } = await authApi.me()
      connectSocket()
      set({ user, isAuthenticated: true, isCheckingAuth: false })
    } catch {
      setStoredToken('')
      disconnectSocket()
      set({ user: null, isAuthenticated: false, isCheckingAuth: false })
    }
  },

  login: async (email, password) => {
    set({ authLoading: true, authError: '' })
    try {
      const { user, token } = await authApi.login({ email, password })
      if (token) setStoredToken(token)
      connectSocket()
      set({ user, isAuthenticated: true, authLoading: false })
      return true
    } catch (err) {
      set({ authLoading: false, authError: getErrorMessage(err, 'Sign in failed') })
      return false
    }
  },

  signup: async (name, email, password, phone = '') => {
    set({ authLoading: true, authError: '' })
    try {
      const { user, token } = await authApi.signup({ name, email, password, phone })
      if (token) setStoredToken(token)
      connectSocket()
      set({ user, isAuthenticated: true, authLoading: false })
      return true
    } catch (err) {
      set({ authLoading: false, authError: getErrorMessage(err, 'Signup failed') })
      return false
    }
  },

  updateProfile: async (payload) => {
    const { user } = await usersApi.updateMe(payload)
    set({ user })
    return user
  },

  uploadAvatar: async (file) => {
    const uploaded = await messagesApi.uploadFile(file)
    const { user } = await usersApi.updateMe({ avatar: uploaded.url })
    set({ user })
    return user
  },

  logout: async () => {
    try {
      await authApi.logout()
    } catch {
      // ignore network error during logout
    }
    setStoredToken('')
    disconnectSocket()
    set({ user: null, isAuthenticated: false, authError: '' })
  }
}))
