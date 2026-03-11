const { Op } = require('sequelize')
const Medication = require('../models/Medication')

exports.list = async (req, res) => {
  try {
    const { q, in_stock, is_active } = req.query
    const where = {}
    if (q) where.name = { [Op.like]: `%${q}%` }
    if (is_active !== undefined) where.is_active = is_active === 'true'
    if (in_stock === 'true') where.stock_quantity = { [Op.gt]: 0 }
    const rows = await Medication.findAll({ where, order: [['name','ASC']] })
    res.json(rows)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.get = async (req, res) => {
  try {
    const row = await Medication.findByPk(req.params.id)
    if (!row) return res.status(404).json({ message: 'Medication not found' })
    res.json(row)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.create = async (req, res) => {
  try {
    const payload = sanitizeMedicationPayload(req.body)
    const created = await Medication.create(payload)
    res.status(201).json(created)
  } catch (e) {
    if (e?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'Mã thuốc đã tồn tại' })
    }
    res.status(500).json({ message: e.message })
  }
}

exports.update = async (req, res) => {
  try {
    const row = await Medication.findByPk(req.params.id)
    if (!row) return res.status(404).json({ message: 'Medication not found' })
    await row.update(sanitizeMedicationPayload(req.body))
    res.json(row)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.remove = async (req, res) => {
  try {
    const row = await Medication.findByPk(req.params.id)
    if (!row) return res.status(404).json({ message: 'Medication not found' })
    await row.destroy()
    res.json({ message: 'Deleted' })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

function sanitizeMedicationPayload(body) {
  const toNumber = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
  const parseDate = (v) => {
    if (!v) return null
    if (typeof v === 'string' && v.includes('/')) {
      // dd/MM/yyyy → yyyy-MM-dd
      const [d,m,y] = v.split('/')
      if (d && m && y) return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`
    }
    return v
  }
  return {
    code: body.code,
    name: body.name,
    form: body.form,
    strength: body.strength,
    unit: body.unit,
    unit_price: toNumber(body.unit_price),
    stock_quantity: toNumber(body.stock_quantity),
    expiry_date: parseDate(body.expiry_date),
    description: body.description,
    is_active: typeof body.is_active === 'boolean' ? body.is_active : body.is_active === 'true' ? true : body.is_active === 'false' ? false : undefined,
  }
}


