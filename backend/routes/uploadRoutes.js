const express = require('express')
const router = express.Router()
const multer = require('multer')
const path = require('path')

// Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9_-]/gi, '_')
    cb(null, `${Date.now()}_${base}${ext}`)
  }
})

const fileFilter = (req, file, cb) => {
  if (/^image\//.test(file.mimetype)) cb(null, true)
  else cb(new Error('Only image files are allowed'))
}

const upload = multer({ storage, fileFilter })

router.post('/image', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
  const url = `/uploads/${req.file.filename}`
  res.json({ url })
})

module.exports = router


