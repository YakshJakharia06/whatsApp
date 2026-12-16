import { Router } from 'express'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { normalizePhone } from '../utils/phone.js'
import { cookieOptions, requireAuth, setAuthCookie, signToken } from '../middleware/auth.js'

const router = Router()

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' })
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must contain at least 6 characters' })
    }

    const phoneResult = normalizePhone(phone)
    if (!phoneResult.ok) {
      return res.status(400).json({ message: phoneResult.message })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const exists = await User.findOne({ email: normalizedEmail })
    if (exists) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: phoneResult.value
    })

    const token = signToken(user._id.toString())
    setAuthCookie(res, token)
    return res.status(201).json({ user: user.toSafeJSON(), token })
  } catch (err) {
    console.error('Signup error:', err)
    return res.status(500).json({ message: 'Failed to create account' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    const token = signToken(user._id.toString())
    setAuthCookie(res, token)
    return res.json({ user: user.toSafeJSON(), token })
  } catch (err) {
    console.error('Login error:', err)
    return res.status(500).json({ message: 'Failed to sign in' })
  }
})

router.post('/logout', (_req, res) => {
  res.clearCookie('token', cookieOptions())
  return res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user.toSafeJSON() })
})

export default router