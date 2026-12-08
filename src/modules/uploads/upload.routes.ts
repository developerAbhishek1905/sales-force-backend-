import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { ApiError } from '../../core/ApiError.js'

// Pictures and documents (receipts, bills, category / brand images...) are stored on disk and served from /uploads.
// UPLOAD_DIR lets a host point this at a persistent disk (e.g. /var/data/uploads on Render); default: ./uploads
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? path.join(process.cwd(), 'uploads'))
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// Only these extensions are accepted. Nothing a browser can run (html, svg, js) is allowed.
const ALLOWED = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.ppt', '.pptx',
])
const MAX_MB = 5

/** "My Bill (1).PDF" -> "my-bill-1" (kept in the stored name so people can recognise the file). */
const safeBase = (name: string) =>
  path.basename(name, path.extname(name)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file'

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // <random id>-<readable name>.<ext>: the extension is checked below, the name is cleaned
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}-${safeBase(file.originalname)}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.has(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(ApiError.badRequest('Allowed files: images, PDF, Word, Excel, CSV, text and PowerPoint')),
})

export const uploadRouter = Router()

uploadRouter.post('/', upload.single('file'), (req, res) => {
  if (!req.file) throw ApiError.badRequest('Choose a file to upload')
  res.status(201).json({ data: { url: `/uploads/${req.file.filename}` } })
})
