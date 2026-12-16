import { api } from './client'

export const authApi = {
  signup: (payload) => api.post('/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data)
}

export const usersApi = {
  search: (search = '') => api.get('/users', { params: { search } }).then((r) => r.data),
  updateMe: (payload) => api.patch('/users/me', payload).then((r) => r.data)
}

export const chatsApi = {
  list: () => api.get('/chats').then((r) => r.data),
  createDirect: (participantId) => api.post('/chats', { participantId }).then((r) => r.data),
  createGroup: (payload) => api.post('/chats/group', payload).then((r) => r.data),
  togglePin: (chatId) => api.patch(`/chats/${chatId}/pin`).then((r) => r.data),
  markRead: (chatId) => api.patch(`/chats/${chatId}/read`).then((r) => r.data),
  clearMessages: (chatId) => api.delete(`/chats/${chatId}/messages`).then((r) => r.data)
}

export const messagesApi = {
  list: (chatId) => api.get(`/messages/${chatId}`).then((r) => r.data),
  send: (payload) => api.post('/messages', payload).then((r) => r.data),
  remove: (messageId, scope = 'me') =>
    api.delete(`/messages/${messageId}`, { params: { scope } }).then((r) => r.data),
  react: (messageId, emoji) =>
    api.post(`/messages/${messageId}/react`, { emoji }).then((r) => r.data),
  uploadFile: (file, fileName) => {
    const form = new FormData()
    form.append('file', file, fileName || file.name || 'attachment')
    return api.post('/upload', form).then((r) => r.data)
  }
}
