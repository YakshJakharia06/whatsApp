import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const JWT_EXPIRES_IN = '7d'

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'whatsapp-clone-local-dev-secret-key-2026'
}

export function signToken(userId) {
  return jwt.sign({ userId }, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN })
}

export function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd
  }
}

export function setAuthCookie(res, token) {
  res.cookie('token', token, {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000
  })
}

export function extractToken(req) {
  if (req.cookies?.token) return req.cookies.token
  const auth = req.headers.authorization
  if (auth && auth.startsWith('Bearer ')) return auth.slice(7)
  return null
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req)
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' })
    }
    const payload = jwt.verify(token, getJwtSecret())
    const user = await User.findById(payload.userId)
    if (!user) {
      return res.status(401).json({ message: 'User not found' })
    }
    req.user = user
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}
