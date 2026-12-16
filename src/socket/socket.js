import { io } from 'socket.io-client'
import { getStoredToken } from '../api/client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

let socket = null

export function connectSocket() {
  const token = getStoredToken()
  if (socket) {
    if (!socket.connected) {
      socket.auth = { token }
      socket.connect()
    }
    return socket
  }

  socket = io(SOCKET_URL, {
    withCredentials: true,
    auth: { token },
    autoConnect: true
  })

  return socket
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
