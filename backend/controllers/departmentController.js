const Department = require('../models/Department');

// Tạo khoa
exports.createDepartment = async (req, res) => {
  try {
    const { code, name } = req.body;
    const [department, created] = await Department.findOrCreate({
      where: { code },
      defaults: { name }
    });
    if (!created) return res.status(400).json({ message: 'Department already exists' });
    res.json(department);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy tất cả khoa
exports.getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.findAll();
    res.json(departments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy khoa theo id
exports.getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findByPk(req.params.id);
    if (!department) return res.status(404).json({ message: 'Not found' });
    res.json(department);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cập nhật khoa
exports.updateDepartment = async (req, res) => {
  try {
    const department = await Department.findByPk(req.params.id);
    if (!department) return res.status(404).json({ message: 'Not found' });

    const { code, name } = req.body;
    await department.update({ code, name });
    res.json(department);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Xóa khoa
exports.deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findByPk(req.params.id);
    if (!department) return res.status(404).json({ message: 'Not found' });

    await department.destroy();
    res.json({ message: 'Department deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
