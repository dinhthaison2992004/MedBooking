const { Op } = require('sequelize')
const { LabOrder, LabResult, Encounter, Patient, Profile } = require('../models')

exports.listOrders = async (req, res) => {
  try {
    const { status } = req.query
    const where = {}
    if (status) {
      const map = { pending: 'ordered', in_progress: 'processing', completed: 'completed', cancelled: 'cancelled' }
      where.status = map[status] || status
    }
    const rows = await LabOrder.findAll({
      where,
      include: [
        { model: LabResult },
        { model: Encounter, include: [{ model: Patient, include: [{ model: Profile, attributes: ['full_name','phone'] }] }] }
      ],
      order: [['ordered_at','DESC']]
    })
    res.json(rows)
  } catch (e) { res.status(500).json({ message: e.message }) }
}

exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body
    const map = { pending: 'ordered', in_progress: 'processing', completed: 'completed', cancelled: 'cancelled' }
    const next = map[status] || status
    const allowed = ['ordered','processing','completed','cancelled']
    if (!allowed.includes(next)) return res.status(400).json({ message: 'Invalid status' })
    const order = await LabOrder.findByPk(id)
    if (!order) return res.status(404).json({ message: 'Lab order not found' })
    await order.update({ status: next })
    res.json(order)
  } catch (e) { res.status(500).json({ message: e.message }) }
}

exports.saveResult = async (req, res) => {
  try {
  const { id } = req.params
  const order = await LabOrder.findByPk(id)
    if (!order) return res.status(404).json({ message: 'Lab order not found' })
  const { result_text, result_value, unit, reference_range, file_url } = req.body
  let result = await LabResult.findOne({ where: { lab_order_id: id } })
  const payload = {
    lab_order_id: id,
    result_text,
    result_value,
    result_unit: unit,
    reference_range,
    file_url,
    completed_at: new Date()
  }
  if (!result) {
    result = await LabResult.create(payload)
  } else {
    await result.update(payload)
  }
  await order.update({ status: 'completed' })
  res.json({ order, result })
  } catch (e) { res.status(500).json({ message: e.message }) }
}


