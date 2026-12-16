import { Router } from 'express'
import Chat from '../models/Chat.js'
import Message from '../models/Message.js'
import { requireAuth } from '../middleware/auth.js'
import { formatChatForUser } from '../utils/formatters.js'

const router = Router()

const chatPopulate = [
  { path: 'participants', select: 'name email about avatar phone online lastSeen' },
  {
    path: 'lastMessage',
    populate: { path: 'sender', select: 'name avatar' }
  }
]

router.get('/', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const chats = await Chat.find({ participants: req.user._id })
      .populate(chatPopulate)
      .sort({ updatedAt: -1 })

    const formatted = chats.map((c) => formatChatForUser(c, currentUserId))
    formatted.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    })

    return res.json({ chats: formatted })
  } catch (err) {
    console.error('Fetch chats error:', err)
    return res.status(500).json({ message: 'Failed to load chats' })
  }
})

router.post('/', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const { participantId } = req.body
    if (!participantId || participantId === currentUserId) {
      return res.status(400).json({ message: 'Valid participantId is required' })
    }

    let chat = await Chat.findOne({
      isGroup: false,
      participants: { $all: [req.user._id, participantId], $size: 2 }
    }).populate(chatPopulate)

    let created = false
    if (!chat) {
      chat = await Chat.create({
        isGroup: false,
        participants: [req.user._id, participantId]
      })
      await chat.populate(chatPopulate)
      created = true
    }

    const io = req.app.get('io')
    if (created && io) {
      for (const p of chat.participants) {
        const pid = p._id.toString()
        io.to(`user:${pid}`).emit('chat:created', { chat: formatChatForUser(chat, pid) })
      }
    }

    return res.status(created ? 201 : 200).json({ chat: formatChatForUser(chat, currentUserId) })
  } catch (err) {
    console.error('Create direct chat error:', err)
    return res.status(500).json({ message: 'Failed to open chat' })
  }
})

router.post('/group', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const { name, participantIds = [], avatar = '' } = req.body
    if (!name?.trim()) {
      return res.status(400).json({ message: 'Group name is required' })
    }

    const uniqueParticipants = Array.from(new Set([currentUserId, ...participantIds]))
    if (uniqueParticipants.length < 2) {
      return res.status(400).json({ message: 'Select at least 1 other member for the group' })
    }

    const chat = await Chat.create({
      isGroup: true,
      name: name.trim(),
      avatar,
      participants: uniqueParticipants,
      admins: [req.user._id]
    })
    await chat.populate(chatPopulate)

    const io = req.app.get('io')
    if (io) {
      for (const p of chat.participants) {
        const pid = p._id.toString()
        io.to(`user:${pid}`).emit('chat:created', { chat: formatChatForUser(chat, pid) })
      }
    }

    return res.status(201).json({ chat: formatChatForUser(chat, currentUserId) })
  } catch (err) {
    console.error('Create group error:', err)
    return res.status(500).json({ message: 'Failed to create group' })
  }
})

router.patch('/:chatId/pin', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Chat not found' })

    const isPinned = chat.pinnedBy.some((id) => id.toString() === currentUserId)
    if (isPinned) {
      chat.pinnedBy = chat.pinnedBy.filter((id) => id.toString() !== currentUserId)
    } else {
      chat.pinnedBy.push(req.user._id)
    }
    await chat.save()

    return res.json({ pinned: !isPinned })
  } catch (err) {
    console.error('Pin chat error:', err)
    return res.status(500).json({ message: 'Failed to update pin state' })
  }
})

router.patch('/:chatId/read', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Chat not found' })

    const unreadMessages = await Message.find({
      chat: chat._id,
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id }
    }).select('_id sender')

    if (unreadMessages.length > 0) {
      await Message.updateMany(
        { _id: { $in: unreadMessages.map((m) => m._id) } },
        { $addToSet: { deliveredTo: req.user._id, readBy: req.user._id } }
      )
    }

    chat.unreadCounts.set(currentUserId, 0)
    await chat.save()

    const io = req.app.get('io')
    if (io && unreadMessages.length > 0) {
      io.to(`chat:${chat._id.toString()}`).emit('message:status', {
        chatId: chat._id.toString(),
        messageIds: unreadMessages.map((m) => m._id.toString()),
        status: 'read',
        userId: currentUserId
      })
    }

    return res.json({ ok: true })
  } catch (err) {
    console.error('Mark read error:', err)
    return res.status(500).json({ message: 'Failed to mark chat as read' })
  }
})

router.delete('/:chatId/messages', requireAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Chat not found' })

    await Message.updateMany(
      { chat: chat._id },
      { $addToSet: { deletedFor: req.user._id } }
    )

    chat.unreadCounts.set(req.user._id.toString(), 0)
    await chat.save()

    return res.json({ ok: true })
  } catch (err) {
    console.error('Clear chat error:', err)
    return res.status(500).json({ message: 'Failed to clear chat messages' })
  }
})

export default router
