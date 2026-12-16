export function formatTimeShort(dateValue) {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  if (isSameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()

  if (isYesterday) return 'Yesterday'
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function computeMessageStatus(messageDoc, currentUserId, participantIds = []) {
  const senderId = (messageDoc.sender?._id || messageDoc.sender)?.toString()
  if (senderId !== currentUserId) return undefined

  const others = participantIds
    .map((id) => id.toString())
    .filter((id) => id !== currentUserId)

  if (others.length === 0) return 'read'

  const readIds = new Set((messageDoc.readBy || []).map((id) => id.toString()))
  if (others.some((id) => readIds.has(id))) return 'read'

  const deliveredIds = new Set((messageDoc.deliveredTo || []).map((id) => id.toString()))
  if (others.some((id) => deliveredIds.has(id))) return 'delivered'

  return 'sent'
}

export function summarizeLastMessage(messageDoc) {
  if (!messageDoc) return 'No messages yet'
  if (messageDoc.deletedForEveryone) return 'This message was deleted'
  if (messageDoc.type === 'image') return messageDoc.text ? `Photo: ${messageDoc.text}` : 'Photo'
  if (messageDoc.type === 'audio') return 'Voice message'
  if (messageDoc.type === 'file') return messageDoc.fileName || 'File attachment'
  return messageDoc.text || ''
}

export function formatMessageForUser(messageDoc, currentUserId, participantIds = [], isGroup = false) {
  const senderObj = messageDoc.sender && typeof messageDoc.sender === 'object' && messageDoc.sender.name
    ? messageDoc.sender
    : null
  const senderId = senderObj ? senderObj._id.toString() : messageDoc.sender?.toString()
  const isMine = senderId === currentUserId

  let replyTo = null
  if (messageDoc.replyTo && typeof messageDoc.replyTo === 'object' && messageDoc.replyTo._id) {
    const r = messageDoc.replyTo
    const rSenderName = r.sender?.name || 'User'
    replyTo = {
      id: r._id.toString(),
      senderId: (r.sender?._id || r.sender)?.toString(),
      author: (r.sender?._id || r.sender)?.toString() === currentUserId ? 'You' : rSenderName,
      text: r.deletedForEveryone ? 'This message was deleted' : summarizeLastMessage(r),
      type: r.type
    }
  }

  return {
    id: messageDoc._id.toString(),
    chatId: messageDoc.chat.toString(),
    senderId,
    sender: isMine ? 'me' : 'them',
    author: !isMine && isGroup ? (senderObj?.name || 'Member') : undefined,
    text: messageDoc.deletedForEveryone ? 'This message was deleted' : messageDoc.text,
    type: messageDoc.deletedForEveryone ? 'text' : messageDoc.type,
    mediaUrl: messageDoc.deletedForEveryone ? '' : messageDoc.mediaUrl,
    fileName: messageDoc.deletedForEveryone ? '' : messageDoc.fileName,
    fileSize: messageDoc.deletedForEveryone ? 0 : messageDoc.fileSize,
    mimeType: messageDoc.deletedForEveryone ? '' : messageDoc.mimeType,
    deletedForEveryone: Boolean(messageDoc.deletedForEveryone),
    replyTo,
    reactions: (messageDoc.reactions || []).map((r) => ({
      userId: r.user.toString(),
      emoji: r.emoji
    })),
    time: formatTimeShort(messageDoc.createdAt),
    createdAt: messageDoc.createdAt,
    status: computeMessageStatus(messageDoc, currentUserId, participantIds)
  }
}

export function formatChatForUser(chatDoc, currentUserId) {
  const adminIdSet = new Set((chatDoc.admins || []).map((id) => (id._id || id).toString()))
  const participants = (chatDoc.participants || []).map((p) => {
    const id = p._id.toString()
    return {
      id,
      name: p.name,
      email: p.email,
      about: p.about,
      avatar: p.avatar,
      phone: p.phone,
      online: Boolean(p.online),
      lastSeen: p.lastSeen,
      isAdmin: adminIdSet.has(id)
    }
  })

  const participantIds = participants.map((p) => p.id)
  const peer = !chatDoc.isGroup
    ? participants.find((p) => p.id !== currentUserId) || participants[0]
    : null

  const unreadMap = chatDoc.unreadCounts instanceof Map
    ? chatDoc.unreadCounts
    : new Map(Object.entries(chatDoc.unreadCounts || {}))
  const unread = unreadMap.get(currentUserId) || 0
  const pinned = (chatDoc.pinnedBy || []).some((id) => id.toString() === currentUserId)

  const lastMsg = chatDoc.lastMessage && typeof chatDoc.lastMessage === 'object' && chatDoc.lastMessage._id
    ? chatDoc.lastMessage
    : null

  let lastMessageText = 'Start a conversation'
  if (lastMsg) {
    const summary = summarizeLastMessage(lastMsg)
    const lastSenderId = (lastMsg.sender?._id || lastMsg.sender)?.toString()
    if (chatDoc.isGroup && lastSenderId && lastSenderId !== currentUserId && lastMsg.sender?.name) {
      lastMessageText = `${lastMsg.sender.name.split(' ')[0]}: ${summary}`
    } else {
      lastMessageText = summary
    }
  }

  return {
    id: chatDoc._id.toString(),
    group: Boolean(chatDoc.isGroup),
    name: chatDoc.isGroup ? (chatDoc.name || 'Group') : (peer?.name || 'Unknown User'),
    avatar: chatDoc.isGroup ? chatDoc.avatar : (peer?.avatar || ''),
    about: chatDoc.isGroup ? `${participants.length} participants` : (peer?.about || 'Available'),
    phone: chatDoc.isGroup ? '' : (peer?.phone || ''),
    online: chatDoc.isGroup ? false : Boolean(peer?.online),
    lastSeen: chatDoc.isGroup ? null : (peer?.lastSeen || null),
    peerId: peer?.id || null,
    members: chatDoc.isGroup
      ? participants.map((p) => (p.id === currentUserId ? 'You' : p.name.split(' ')[0])).join(', ')
      : undefined,
    participants,
    adminIds: Array.from(adminIdSet),
    isAdmin: Boolean(chatDoc.isGroup && adminIdSet.has(currentUserId)),
    unread,
    pinned,
    lastMessage: lastMessageText,
    time: formatTimeShort(lastMsg?.createdAt || chatDoc.updatedAt),
    updatedAt: lastMsg?.createdAt || chatDoc.updatedAt,
    status: lastMsg ? computeMessageStatus(lastMsg, currentUserId, participantIds) : undefined
  }
}
