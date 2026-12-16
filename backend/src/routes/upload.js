import path from 'node:path'
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { resolveMediaType, upload } from '../middleware/upload.js'
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../config/cloudinary.js'

const router = Router()

router.post('/', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' })
    }

    const type = resolveMediaType(req.file.mimetype)

    if (isCloudinaryConfigured() && req.file.buffer) {
      // Cloudinary handles images, audio/video ('video' resource_type), and raw documents under 'auto'
      const baseName = path.parse(req.file.originalname || 'file').name.replace(/[^a-zA-Z0-9_-]/g, '_')
      const result = await uploadBufferToCloudinary(req.file.buffer, {
        folder: process.env.CLOUDINARY_FOLDER || 'whatsapp-clone',
        resourceType: 'auto',
        publicId: `${Date.now()}-${baseName}`
      })

      return res.status(201).json({
        url: result.secure_url,
        publicId: result.public_id,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        type,
        storage: 'cloudinary'
      })
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`
    const url = `${baseUrl}/uploads/${req.file.filename}`

    return res.status(201).json({
      url,
      path: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      type,
      storage: 'local'
    })
  } catch (err) {
    console.error('Upload error:', err)
    return res.status(500).json({ message: err?.message || 'File upload failed' })
  }
})

export default router
