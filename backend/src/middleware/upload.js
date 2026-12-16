import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { isCloudinaryConfigured } from '../config/cloudinary.js'

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads')
fs.mkdirSync(UPLOADS_DIR, { recursive: true })

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 12)
    const unique = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`
    cb(null, unique)
  }
})

const memoryStorage = multer.memoryStorage()

export const upload = multer({
  storage: {
    _handleFile(req, file, cb) {
      const target = isCloudinaryConfigured() ? memoryStorage : diskStorage
      target._handleFile(req, file, cb)
    },
    _removeFile(req, file, cb) {
      const target = isCloudinaryConfigured() ? memoryStorage : diskStorage
      target._removeFile(req, file, cb)
    }
  },
  limits: { fileSize: 25 * 1024 * 1024 }
})

export function resolveMediaType(mimeType = '') {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('audio/')) return 'audio'
  return 'file'
}
