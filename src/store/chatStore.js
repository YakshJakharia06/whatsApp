import { create } from 'zustand'
import { chatsApi, messagesApi } from '../api/endpoints'
import { getSocket } from '../socket/socket'

function sortChats(list) {
  return [...list].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1
    return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)
  })
}

export const useChatStore = create((set, get) => ({
  chats: [],
  messages: {},
  activeChatId: null,
  loadingChats: false,
  loadingMessages: false,
  sendingMessage: false,
  search: '',
  filter: 'all',
  replyingTo: null,
  typingByChat: {},

  reset: () =>
    set({
      chats: [],
      messages: {},
      activeChatId: null,
      loadingChats: false,
      loadingMessages: false,
      sendingMessage: false,
      search: '',
      filter: 'all',
      replyingTo: null,
      typingByChat: {}
    }),

  setSearch: (search) => set({ search }),
  setFilter: (filter) => set({ filter }),
  setReplyingTo: (message) => set({ replyingTo: message }),
  clearReplyingTo: () => set({ replyingTo: null }),

  fetchChats: async () => {
    set({ loadingChats: true })
    try {
      const { chats } = await chatsApi.list()
      set({ chats: sortChats(chats), loadingChats: false })
    } catch (err) {
      console.error('Failed to load chats:', err)
      set({ loadingChats: false })
    }
  },

  setActiveChat: async (id) => {
    if (!id) {
      set({ activeChatId: null, replyingTo: null })
      return
    }

    set((state) => ({
      activeChatId: id,
      replyingTo: null,
      chats: state.chats.map((chat) => (chat.id === id ? { ...chat, unread: 0 } : chat))
    }))

    const socket = getSocket()
    socket?.emit('chat:join', { chatId: id })

    set({ loadingMessages: true })
    try {
      const { messages } = await messagesApi.list(id)
      set((state) => ({
        messages: { ...state.messages, [id]: messages },
        loadingMessages: false
      }))
      await chatsApi.markRead(id)
    } catch (err) {
      console.error('Failed to load messages:', err)
      set({ loadingMessages: false })
    }
  },

  createDirectChat: async (participantId) => {
    const { chat } = await chatsApi.createDirect(participantId)
    set((state) => {
      const exists = state.chats.some((c) => c.id === chat.id)
      const next = exists
        ? state.chats.map((c) => (c.id === chat.id ? chat : c))
        : [chat, ...state.chats]
      return { chats: sortChats(next) }
    })
    get().setActiveChat(chat.id) // opens the chat right away; messages load in the background
    return chat
  },

  createGroupChat: async ({ name, participantIds }) => {
    const { chat } = await chatsApi.createGroup({ name, participantIds })
    set((state) => ({
      chats: sortChats([chat, ...state.chats.filter((c) => c.id !== chat.id)])
    }))
    await get().setActiveChat(chat.id)
    return chat
  },

  sendMessage: async ({ text = '', file = null, fileName = '', typeOverride = null }) => {
    const { activeChatId, replyingTo } = get()
    if (!activeChatId) return
    if (!text.trim() && !file) return

    set({ sendingMessage: true })
    try {
      let mediaPayload = {}
      if (file) {
        const uploaded = await messagesApi.uploadFile(file, fileName || file.name)
        mediaPayload = {
          type: typeOverride || uploaded.type,
          mediaUrl: uploaded.url,
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSize,
          mimeType: uploaded.mimeType
        }
      }

      const { message, chat } = await messagesApi.send({
        chatId: activeChatId,
        text: text.trim(),
        replyToId: replyingTo?.id || null,
        ...mediaPayload
      })

      set((state) => {
        const existing = state.messages[activeChatId] || []
        const deduped = existing.some((m) => m.id === message.id)
          ? existing
          : [...existing, message]
        const updatedChats = state.chats.some((c) => c.id === chat.id)
          ? state.chats.map((c) => (c.id === chat.id ? { ...chat, unread: 0 } : c))
          : [{ ...chat, unread: 0 }, ...state.chats]
        return {
          messages: { ...state.messages, [activeChatId]: deduped },
          chats: sortChats(updatedChats),
          replyingTo: null,
          sendingMessage: false
        }
      })
    } catch (err) {
      console.error('Send message failed:', err)
      set({ sendingMessage: false })
      throw err
    }
  },

  deleteMessage: async (messageId, scope = 'me') => {
    const { activeChatId } = get()
    if (!activeChatId) return
    await messagesApi.remove(messageId, scope)
    set((state) => {
      const list = state.messages[activeChatId] || []
      const nextList =
        scope === 'everyone'
          ? list.map((m) =>
              m.id === messageId
                ? { ...m, deletedForEveryone: true, text: 'This message was deleted', type: 'text', mediaUrl: '' }
                : m
            )
          : list.filter((m) => m.id !== messageId)
      return { messages: { ...state.messages, [activeChatId]: nextList } }
    })
  },

  reactMessage: async (messageId, emoji) => {
    const { activeChatId } = get()
    if (!activeChatId) return
    const { reactions } = await messagesApi.react(messageId, emoji)
    set((state) => ({
      messages: {
        ...state.messages,
        [activeChatId]: (state.messages[activeChatId] || []).map((m) =>
          m.id === messageId ? { ...m, reactions } : m
        )
      }
    }))
  },

  togglePinChat: async (chatId) => {
    const { pinned } = await chatsApi.togglePin(chatId)
    set((state) => ({
      chats: sortChats(state.chats.map((c) => (c.id === chatId ? { ...c, pinned } : c)))
    }))
  },

  clearChatMessages: async (chatId) => {
    await chatsApi.clearMessages(chatId)
    set((state) => ({
      messages: { ...state.messages, [chatId]: [] },
      chats: state.chats.map((c) =>
        c.id === chatId ? { ...c, lastMessage: 'No messages yet', unread: 0 } : c
      )
    }))
  },

  updateGroup: async (chatId, payload) => {
    const { chat } = await chatsApi.updateGroup(chatId, payload)
    set((state) => ({
      chats: sortChats(state.chats.map((c) => (c.id === chat.id ? chat : c)))
    }))
    return chat
  },

  addGroupMembers: async (chatId, participantIds) => {
    const { chat } = await chatsApi.addGroupMembers(chatId, participantIds)
    set((state) => ({
      chats: sortChats(state.chats.map((c) => (c.id === chat.id ? chat : c)))
    }))
    return chat
  },

  removeGroupMember: async (chatId, userId, isSelf = false) => {
    const res = await chatsApi.removeGroupMember(chatId, userId)
    set((state) => {
      if (isSelf || !res.chat) {
        return {
          chats: state.chats.filter((c) => c.id !== chatId),
          activeChatId: state.activeChatId === chatId ? null : state.activeChatId
        }
      }
      return {
        chats: sortChats(state.chats.map((c) => (c.id === res.chat.id ? res.chat : c)))
      }
    })
  },

  setGroupAdmin: async (chatId, userId, isAdmin) => {
    const { chat } = await chatsApi.setGroupAdmin(chatId, userId, isAdmin)
    set((state) => ({
      chats: sortChats(state.chats.map((c) => (c.id === chat.id ? chat : c)))
    }))
    return chat
  },

  bindSocketEvents: () => {
    const socket = getSocket()
    if (!socket) return () => {}

    const onMessageNew = ({ chatId, message, chat }) => {
      const state = get()
      const isCurrentChat = state.activeChatId === chatId

      set((prev) => {
        const existing = prev.messages[chatId] || []
        const hasMsg = existing.some((m) => m.id === message.id)
        const nextMessages = hasMsg ? existing : [...existing, message]

        const nextChat = {
          ...chat,
          unread: isCurrentChat ? 0 : chat.unread
        }
        const existsInList = prev.chats.some((c) => c.id === chatId)
        const nextChats = existsInList
          ? prev.chats.map((c) => (c.id === chatId ? nextChat : c))
          : [nextChat, ...prev.chats]

        return {
          messages: { ...prev.messages, [chatId]: nextMessages },
          chats: sortChats(nextChats)
        }
      })

      if (isCurrentChat && message.sender === 'them') {
        chatsApi.markRead(chatId).catch(() => {})
      }
    }

    const onChatCreated = ({ chat }) => {
      socket.emit('chat:join', { chatId: chat.id })
      set((prev) => {
        if (prev.chats.some((c) => c.id === chat.id)) return prev
        return { chats: sortChats([chat, ...prev.chats]) }
      })
    }

    const onChatUpdated = ({ chat }) => {
      set((prev) => ({
        chats: sortChats(prev.chats.map((c) => (c.id === chat.id ? chat : c)))
      }))
    }

    const onChatRemoved = ({ chatId }) => {
      set((prev) => ({
        chats: prev.chats.filter((c) => c.id !== chatId),
        activeChatId: prev.activeChatId === chatId ? null : prev.activeChatId
      }))
    }

    const onMessageDeleted = ({ chatId, messageId }) => {
      set((prev) => ({
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] || []).map((m) =>
            m.id === messageId
              ? { ...m, deletedForEveryone: true, text: 'This message was deleted', type: 'text', mediaUrl: '' }
              : m
          )
        }
      }))
    }

    const onMessageReaction = ({ chatId, messageId, reactions }) => {
      set((prev) => ({
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] || []).map((m) =>
            m.id === messageId ? { ...m, reactions } : m
          )
        }
      }))
    }

    const onMessageStatus = ({ chatId, messageIds, status }) => {
      const idSet = new Set(messageIds)
      set((prev) => ({
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] || []).map((m) => {
            if (!idSet.has(m.id)) return m
            if (m.status === 'read' && status === 'delivered') return m
            return { ...m, status }
          })
        },
        chats: prev.chats.map((c) =>
          c.id === chatId && c.status ? { ...c, status: c.status === 'read' && status === 'delivered' ? 'read' : status } : c
        )
      }))
    }

    const onUserStatus = ({ userId, online, lastSeen }) => {
      set((prev) => ({
        chats: prev.chats.map((c) => {
          if (!c.group && c.peerId === userId) {
            return { ...c, online, lastSeen }
          }
          if (c.participants) {
            return {
              ...c,
              participants: c.participants.map((p) =>
                p.id === userId ? { ...p, online, lastSeen } : p
              )
            }
          }
          return c
        })
      }))
    }

    const onTypingUpdate = ({ chatId, userId, userName, isTyping }) => {
      set((prev) => {
        const current = { ...(prev.typingByChat[chatId] || {}) }
        if (isTyping) {
          current[userId] = userName
        } else {
          delete current[userId]
        }
        return {
          typingByChat: { ...prev.typingByChat, [chatId]: current }
        }
      })
    }

    socket.on('message:new', onMessageNew)
    socket.on('chat:created', onChatCreated)
    socket.on('chat:updated', onChatUpdated)
    socket.on('chat:removed', onChatRemoved)
    socket.on('message:deleted', onMessageDeleted)
    socket.on('message:reaction', onMessageReaction)
    socket.on('message:status', onMessageStatus)
    socket.on('user:status', onUserStatus)
    socket.on('typing:update', onTypingUpdate)

    return () => {
      socket.off('message:new', onMessageNew)
      socket.off('chat:created', onChatCreated)
      socket.off('chat:updated', onChatUpdated)
      socket.off('chat:removed', onChatRemoved)
      socket.off('message:deleted', onMessageDeleted)
      socket.off('message:reaction', onMessageReaction)
      socket.off('message:status', onMessageStatus)
      socket.off('user:status', onUserStatus)
      socket.off('typing:update', onTypingUpdate)
    }
  }
}))