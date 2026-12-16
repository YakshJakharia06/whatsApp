import { Router } from 'express'
import Chat from '../models/Chat.js'
import Message from '../models/Message.js'
import { requireAuth } from '../middleware/auth.js'
import { formatChatForUser, formatMessageForUser } from '../utils/formatters.js'

const router = Router()

router.get('/:chatId', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Chat not found' })

    const messages = await Message.find({
      chat: chat._id,
      deletedFor: { $ne: req.user._id }
    })
      .populate('sender', 'name avatar')
      .populate({ path: 'replyTo', populate: { path: 'sender', select: 'name' } })
      .sort({ createdAt: 1 })

    const participantIds = chat.participants.map((id) => id.toString())
    return res.json({
      messages: messages.map((m) =>
        formatMessageForUser(m, currentUserId, participantIds, chat.isGroup)
      )
    })
  } catch (err) {
    console.error('Fetch messages error:', err)
    return res.status(500).json({ message: 'Failed to load messages' })
  }
})

router.post('/', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const {
      chatId,
      text = '',
      type = 'text',
      mediaUrl = '',
      fileName = '',
      fileSize = 0,
      mimeType = '',
      replyToId = null
    } = req.body

    if (!chatId) return res.status(400).json({ message: 'chatId is required' })
    if (!text.trim() && !mediaUrl) {
      return res.status(400).json({ message: 'Message text or media is required' })
    }

    const chat = await Chat.findOne({ _id: chatId, participants: req.user._id })
      .populate('participants', 'name email about avatar phone online lastSeen')
    if (!chat) return res.status(404).json({ message: 'Chat not found' })

    const onlineUsers = req.app.get('onlineUsers') || new Map()
    const deliveredTo = chat.participants
      .map((p) => p._id)
      .filter((id) => id.toString() !== currentUserId && onlineUsers.has(id.toString()))

    const message = await Message.create({
      chat: chat._id,
      sender: req.user._id,
      text: text.trim(),
      type,
      mediaUrl,
      fileName,
      fileSize,
      mimeType,
      replyTo: replyToId || null,
      deliveredTo,
      readBy: [req.user._id]
    })

    await message.populate('sender', 'name avatar')
    await message.populate({ path: 'replyTo', populate: { path: 'sender', select: 'name' } })

    chat.lastMessage = message._id
    for (const p of chat.participants) {
      const pid = p._id.toString()
      if (pid !== currentUserId) {
        const prev = chat.unreadCounts.get(pid) || 0
        chat.unreadCounts.set(pid, prev + 1)
      }
    }
    await chat.save()
    await chat.populate({ path: 'lastMessage', populate: { path: 'sender', select: 'name avatar' } })

    const participantIds = chat.participants.map((p) => p._id.toString())
    const io = req.app.get('io')

    if (io) {
      for (const pid of participantIds) {
        io.to(`user:${pid}`).emit('message:new', {
          chatId: chat._id.toString(),
          message: formatMessageForUser(message, pid, participantIds, chat.isGroup),
          chat: formatChatForUser(chat, pid)
        })
      }
    }

    return res.status(201).json({
      message: formatMessageForUser(message, currentUserId, participantIds, chat.isGroup),
      chat: formatChatForUser(chat, currentUserId)
    })
  } catch (err) {
    console.error('Send message error:', err)
    return res.status(500).json({ message: 'Failed to send message' })
  }
})

router.delete('/:messageId', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const scope = req.query.scope === 'everyone' ? 'everyone' : 'me'

    const message = await Message.findById(req.params.messageId)
    if (!message) return res.status(404).json({ message: 'Message not found' })

    const chat = await Chat.findOne({ _id: message.chat, participants: req.user._id })
    if (!chat) return res.status(403).json({ message: 'Access denied' })

    if (scope === 'everyone') {
      if (message.sender.toString() !== currentUserId) {
        return res.status(403).json({ message: 'Only sender can delete for everyone' })
      }
      message.deletedForEveryone = true
      message.text = ''
      message.mediaUrl = ''
      await message.save()

      const io = req.app.get('io')
      if (io) {
        io.to(`chat:${chat._id.toString()}`).emit('message:deleted', {
          chatId: chat._id.toString(),
          messageId: message._id.toString(),
          scope: 'everyone'
        })
      }
    } else {
      await Message.updateOne(
        { _id: message._id },
        { $addToSet: { deletedFor: req.user._id } }
      )
    }

    return res.json({ ok: true, scope })
  } catch (err) {
    console.error('Delete message error:', err)
    return res.status(500).json({ message: 'Failed to delete message' })
  }
})

router.post('/:messageId/react', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const { emoji } = req.body
    if (!emoji) return res.status(400).json({ message: 'Emoji is required' })

    const message = await Message.findById(req.params.messageId)
    if (!message) return res.status(404).json({ message: 'Message not found' })

    const chat = await Chat.findOne({ _id: message.chat, participants: req.user._id })
    if (!chat) return res.status(403).json({ message: 'Access denied' })

    const existingIdx = message.reactions.findIndex(
      (r) => r.user.toString() === currentUserId
    )
    if (existingIdx >= 0) {
      if (message.reactions[existingIdx].emoji === emoji) {
        message.reactions.splice(existingIdx, 1)
      } else {
        message.reactions[existingIdx].emoji = emoji
      }
    } else {
      message.reactions.push({ user: req.user._id, emoji })
    }

    await message.save()
    const reactions = message.reactions.map((r) => ({
      userId: r.user.toString(),
      emoji: r.emoji
    }))

    const io = req.app.get('io')
    if (io) {
      io.to(`chat:${chat._id.toString()}`).emit('message:reaction', {
        chatId: chat._id.toString(),
        messageId: message._id.toString(),
        reactions
      })
    }

    return res.json({ reactions })
  } catch (err) {
    console.error('React message error:', err)
    return res.status(500).json({ message: 'Failed to react to message' })
  }
})

export default router
