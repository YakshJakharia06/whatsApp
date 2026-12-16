import 'dotenv/config'
import http from 'node:http'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import { Server } from 'socket.io'

import { connectDB } from './config/db.js'
import { isCloudinaryConfigured } from './config/cloudinary.js'
import { UPLOADS_DIR } from './middleware/upload.js'
import { seedDemoDataIfEmpty } from './utils/seed.js'
import { initSocket } from './socket/index.js'

import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import chatRoutes from './routes/chats.js'
import messageRoutes from './routes/messages.js'
import uploadRoutes from './routes/upload.js'

const app = express()
app.set('trust proxy', 1)
const server = http.createServer(app)

const clientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean)

const LOCAL_DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

function isAllowedOrigin(origin) {
  if (!origin) return true
  const normalized = origin.replace(/\/+$/, '')
  if (clientOrigins.includes(normalized)) return true
  if (process.env.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_RE.test(normalized)) return true
  return false
}

const corsOptions = {
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true)
    }
    console.warn(`Blocked CORS origin: ${origin} (allowed: ${clientOrigins.join(', ')})`)
    return callback(null, false)
  },
  credentials: true
}

app.use(cors(corsOptions))
app.use(express.json({ limit: '10mb' }))
app.use(cookieParser())
app.use('/uploads', express.static(UPLOADS_DIR))

app.get(['/', '/api'], (_req, res) => {
  res.json({ ok: true, service: 'whatsapp-clone-backend', health: '/api/health' })
})

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'whatsapp-clone-backend',
    storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
    dbConnected: mongoose.connection.readyState === 1
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/chats', chatRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/upload', uploadRoutes)

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err)
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' })
})

const io = new Server(server, {
  cors: corsOptions
})
app.set('io', io)
initSocket(io, app)

const PORT = Number(process.env.PORT || 5000)

async function start() {
  await connectDB()
  await seedDemoDataIfEmpty()
  server.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`)
  })
}

start().catch((err) => {
  console.error('Failed to start backend:', err)
  process.exit(1)
})
