import { Router } from 'express'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  try {
    const search = (req.query.search || '').toString().trim()
    const query = { _id: { $ne: req.user._id } }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ]
    }
    const users = await User.find(query).sort({ name: 1 }).limit(50)
    return res.json({ users: users.map((u) => u.toSafeJSON()) })
  } catch (err) {
    console.error('List users error:', err)
    return res.status(500).json({ message: 'Failed to fetch contacts' })
  }
})

router.patch('/me', requireAuth, async (req, res) => {
  try {
    const { name, about, avatar, phone } = req.body
    if (typeof name === 'string' && name.trim()) req.user.name = name.trim()
    if (typeof about === 'string') req.user.about = about.trim() || 'Available'
    if (typeof avatar === 'string') req.user.avatar = avatar
    if (typeof phone === 'string') req.user.phone = phone.trim()

    await req.user.save()
    return res.json({ user: req.user.toSafeJSON() })
  } catch (err) {
    console.error('Update profile error:', err)
    return res.status(500).json({ message: 'Failed to update profile' })
  }
})

export default router
