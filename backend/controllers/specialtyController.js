const { Specialty } = require('../models');

// Tạo Specialty
exports.createSpecialty = async (req, res) => {
  try {
    const { code, name } = req.body;
    if (!code || !name) return res.status(400).json({ message: 'Code và name là bắt buộc' });

    const existing = await Specialty.findOne({ where: { code } });
    if (existing) return res.status(400).json({ message: 'Code đã tồn tại' });

    const specialty = await Specialty.create({ code, name });
    res.status(201).json(specialty);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy tất cả Specialty
exports.getAllSpecialties = async (req, res) => {
  try {
    const specialties = await Specialty.findAll();
    res.json(specialties);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy Specialty theo ID
exports.getSpecialtyById = async (req, res) => {
  try {
    const specialty = await Specialty.findByPk(req.params.id);
    if (!specialty) return res.status(404).json({ message: 'Specialty not found' });
    res.json(specialty);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cập nhật Specialty
exports.updateSpecialty = async (req, res) => {
  try {
    const specialty = await Specialty.findByPk(req.params.id);
    if (!specialty) return res.status(404).json({ message: 'Specialty not found' });

    const { code, name } = req.body;
    await specialty.update({ code, name });
    res.json(specialty);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Xoá Specialty
exports.deleteSpecialty = async (req, res) => {
  try {
    const specialty = await Specialty.findByPk(req.params.id);
    if (!specialty) return res.status(404).json({ message: 'Specialty not found' });

    await specialty.destroy();
    res.json({ message: 'Specialty deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
