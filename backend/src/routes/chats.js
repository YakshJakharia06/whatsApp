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

function isGroupAdmin(chat, userId) {
  return (chat.admins || []).some((id) => id.toString() === userId)
}

function emitChatUpdated(io, chat) {
  if (!io) return
  for (const p of chat.participants) {
    const pid = (p._id || p).toString()
    io.to(`user:${pid}`).emit('chat:updated', { chat: formatChatForUser(chat, pid) })
  }
}

router.patch('/:chatId/group', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const chat = await Chat.findOne({ _id: req.params.chatId, isGroup: true, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Group not found' })
    if (!isGroupAdmin(chat, currentUserId)) {
      return res.status(403).json({ message: 'Only group admins can edit group info' })
    }

    const { name, avatar } = req.body
    if (typeof name === 'string' && name.trim()) chat.name = name.trim()
    if (typeof avatar === 'string') chat.avatar = avatar
    await chat.save()
    await chat.populate(chatPopulate)

    emitChatUpdated(req.app.get('io'), chat)
    return res.json({ chat: formatChatForUser(chat, currentUserId) })
  } catch (err) {
    console.error('Update group error:', err)
    return res.status(500).json({ message: 'Failed to update group' })
  }
})

router.post('/:chatId/members', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const { participantIds = [] } = req.body
    const chat = await Chat.findOne({ _id: req.params.chatId, isGroup: true, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Group not found' })
    if (!isGroupAdmin(chat, currentUserId)) {
      return res.status(403).json({ message: 'Only group admins can add members' })
    }

    const existingSet = new Set(chat.participants.map((id) => id.toString()))
    const addedIds = participantIds.filter((id) => id && !existingSet.has(id.toString()))
    if (addedIds.length === 0) {
      await chat.populate(chatPopulate)
      return res.json({ chat: formatChatForUser(chat, currentUserId) })
    }

    chat.participants.push(...addedIds)
    await chat.save()
    await chat.populate(chatPopulate)

    const io = req.app.get('io')
    if (io) {
      for (const p of chat.participants) {
        const pid = p._id.toString()
        const event = addedIds.includes(pid) ? 'chat:created' : 'chat:updated'
        io.to(`user:${pid}`).emit(event, { chat: formatChatForUser(chat, pid) })
      }
    }

    return res.json({ chat: formatChatForUser(chat, currentUserId) })
  } catch (err) {
    console.error('Add members error:', err)
    return res.status(500).json({ message: 'Failed to add members' })
  }
})

router.delete('/:chatId/members/:userId', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const targetUserId = req.params.userId
    const chat = await Chat.findOne({ _id: req.params.chatId, isGroup: true, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Group not found' })

    const isSelfLeave = targetUserId === currentUserId
    if (!isSelfLeave && !isGroupAdmin(chat, currentUserId)) {
      return res.status(403).json({ message: 'Only group admins can remove members' })
    }

    chat.participants = chat.participants.filter((id) => id.toString() !== targetUserId)
    chat.admins = (chat.admins || []).filter((id) => id.toString() !== targetUserId)

    const io = req.app.get('io')
    io?.to(`user:${targetUserId}`).emit('chat:removed', { chatId: chat._id.toString() })

    if (chat.participants.length === 0) {
      await Message.deleteMany({ chat: chat._id })
      await Chat.deleteOne({ _id: chat._id })
      return res.json({ removed: true, deletedGroup: true })
    }

    if (chat.admins.length === 0) {
      chat.admins = [chat.participants[0]]
    }

    await chat.save()
    await chat.populate(chatPopulate)
    emitChatUpdated(io, chat)

    return res.json({
      removed: true,
      chat: isSelfLeave ? null : formatChatForUser(chat, currentUserId)
    })
  } catch (err) {
    console.error('Remove member error:', err)
    return res.status(500).json({ message: 'Failed to update group membership' })
  }
})

router.patch('/:chatId/admins/:userId', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.user._id.toString()
    const targetUserId = req.params.userId
    const { isAdmin } = req.body

    const chat = await Chat.findOne({ _id: req.params.chatId, isGroup: true, participants: req.user._id })
    if (!chat) return res.status(404).json({ message: 'Group not found' })
    if (!isGroupAdmin(chat, currentUserId)) {
      return res.status(403).json({ message: 'Only group admins can change admin roles' })
    }

    const isMember = chat.participants.some((id) => id.toString() === targetUserId)
    if (!isMember) return res.status(404).json({ message: 'User is not a group member' })

    if (isAdmin) {
      if (!isGroupAdmin(chat, targetUserId)) {
        chat.admins.push(targetUserId)
      }
    } else {
      const remainingAdmins = (chat.admins || []).filter((id) => id.toString() !== targetUserId)
      if (remainingAdmins.length === 0) {
        return res.status(400).json({ message: 'Group must have at least one admin' })
      }
      chat.admins = remainingAdmins
    }

    await chat.save()
    await chat.populate(chatPopulate)
    emitChatUpdated(req.app.get('io'), chat)

    return res.json({ chat: formatChatForUser(chat, currentUserId) })
  } catch (err) {
    console.error('Update admin role error:', err)
    return res.status(500).json({ message: 'Failed to update admin role' })
  }
})

export default router
