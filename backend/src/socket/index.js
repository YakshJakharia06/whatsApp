import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import Chat from '../models/Chat.js'
import Message from '../models/Message.js'
import { getJwtSecret } from '../middleware/auth.js'

function parseCookies(cookieHeader = '') {
  const cookies = {}
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx > 0) {
      const key = part.slice(0, idx).trim()
      const val = decodeURIComponent(part.slice(idx + 1).trim())
      cookies[key] = val
    }
  }
  return cookies
}

export function initSocket(io, app) {
  const onlineUsers = new Map()
  app.set('onlineUsers', onlineUsers)

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie)
      const token = socket.handshake.auth?.token || cookies.token
      if (!token) return next(new Error('Unauthorized'))

      const payload = jwt.verify(token, getJwtSecret())
      const user = await User.findById(payload.userId)
      if (!user) return next(new Error('User not found'))

      socket.userId = user._id.toString()
      socket.userName = user.name
      socket.userAvatar = user.avatar
      next()
    } catch {
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', async (socket) => {
    const userId = socket.userId
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set())
    }
    onlineUsers.get(userId).add(socket.id)

    socket.join(`user:${userId}`)

    try {
      const chats = await Chat.find({ participants: userId }).select('_id')
      for (const c of chats) {
        socket.join(`chat:${c._id.toString()}`)
      }

      if (onlineUsers.get(userId).size === 1) {
        await User.updateOne({ _id: userId }, { online: true, lastSeen: new Date() })
        io.emit('user:status', { userId, online: true, lastSeen: new Date().toISOString() })

        // Mark messages sent to this user's chats as delivered
        const chatIds = chats.map((c) => c._id)
        const pending = await Message.find({
          chat: { $in: chatIds },
          sender: { $ne: userId },
          deliveredTo: { $ne: userId }
        }).select('_id chat')

        if (pending.length > 0) {
          await Message.updateMany(
            { _id: { $in: pending.map((m) => m._id) } },
            { $addToSet: { deliveredTo: userId } }
          )
          const byChat = new Map()
          for (const m of pending) {
            const cid = m.chat.toString()
            if (!byChat.has(cid)) byChat.set(cid, [])
            byChat.get(cid).push(m._id.toString())
          }
          for (const [cid, messageIds] of byChat.entries()) {
            io.to(`chat:${cid}`).emit('message:status', {
              chatId: cid,
              messageIds,
              status: 'delivered',
              userId
            })
          }
        }
      }
    } catch (err) {
      console.error('Socket connection setup error:', err)
    }

    socket.on('chat:join', ({ chatId }) => {
      if (chatId) socket.join(`chat:${chatId}`)
    })

    socket.on('typing:start', ({ chatId }) => {
      if (!chatId) return
      socket.to(`chat:${chatId}`).emit('typing:update', {
        chatId,
        userId,
        userName: socket.userName,
        isTyping: true
      })
    })

    socket.on('typing:stop', ({ chatId }) => {
      if (!chatId) return
      socket.to(`chat:${chatId}`).emit('typing:update', {
        chatId,
        userId,
        userName: socket.userName,
        isTyping: false
      })
    })

    // WebRTC call signaling
    socket.on('call:offer', ({ toUserId, chatId, callType, offer }) => {
      if (!toUserId || !offer) return
      io.to(`user:${toUserId}`).emit('call:incoming', {
        fromUserId: userId,
        fromName: socket.userName,
        fromAvatar: socket.userAvatar,
        chatId,
        callType,
        offer
      })
    })

    socket.on('call:answer', ({ toUserId, answer }) => {
      if (!toUserId || !answer) return
      io.to(`user:${toUserId}`).emit('call:answered', {
        fromUserId: userId,
        answer
      })
    })

    socket.on('call:ice-candidate', ({ toUserId, candidate }) => {
      if (!toUserId || !candidate) return
      io.to(`user:${toUserId}`).emit('call:ice-candidate', {
        fromUserId: userId,
        candidate
      })
    })

    socket.on('call:reject', ({ toUserId }) => {
      if (!toUserId) return
      io.to(`user:${toUserId}`).emit('call:rejected', { fromUserId: userId })
    })

    socket.on('call:end', ({ toUserId }) => {
      if (!toUserId) return
      io.to(`user:${toUserId}`).emit('call:ended', { fromUserId: userId })
    })

    socket.on('disconnect', async () => {
      const sockets = onlineUsers.get(userId)
      if (!sockets) return
      sockets.delete(socket.id)
      if (sockets.size === 0) {
        onlineUsers.delete(userId)
        const lastSeen = new Date()
        try {
          await User.updateOne({ _id: userId }, { online: false, lastSeen })
        } catch (err) {
          console.error('Disconnect status update error:', err)
        }
        io.emit('user:status', { userId, online: false, lastSeen: lastSeen.toISOString() })
      }
    })
  })
}
