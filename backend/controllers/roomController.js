const Room = require('../models/Room');

exports.list = async (req, res) => {
  try {
    const rows = await Room.findAll({ order: [['code','ASC']] })
    res.json(rows)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.get = async (req, res) => {
  try {
    const row = await Room.findByPk(req.params.id)
    if (!row) return res.status(404).json({ message: 'Not found' })
    res.json(row)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.create = async (req, res) => {
  try {
    const { code, name } = req.body
    if (!code) return res.status(400).json({ message: 'code is required' })
    const exists = await Room.findOne({ where: { code } })
    if (exists) return res.status(400).json({ message: 'Room code already exists' })
    const row = await Room.create({ code, name: name || null })
    res.status(201).json(row)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.update = async (req, res) => {
  try {
    const row = await Room.findByPk(req.params.id)
    if (!row) return res.status(404).json({ message: 'Not found' })
    const { code, name } = req.body
    if (code) row.code = code
    if (name !== undefined) row.name = name
    await row.save()
    res.json(row)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.remove = async (req, res) => {
  try {
    const row = await Room.findByPk(req.params.id)
    if (!row) return res.status(404).json({ message: 'Not found' })
    await row.destroy()
    res.json({ message: 'Deleted' })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}


