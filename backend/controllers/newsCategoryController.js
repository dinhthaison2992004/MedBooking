const { NewsCategory, News } = require('../models');
const { Op } = require('sequelize');

// Tạo danh mục tin tức
exports.create = async (req, res) => {
  try {
    const { name, slug, description, is_active, sort_order } = req.body;
    
    // Tự động tạo slug nếu không có
    let finalSlug = slug || name.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    
    const category = await NewsCategory.create({
      name,
      slug: finalSlug,
      description: description || null,
      is_active: is_active !== undefined ? is_active : true,
      sort_order: sort_order || 0
    });
    
    res.status(201).json(category);
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Slug đã tồn tại' });
    }
    res.status(500).json({ message: err.message });
  }
};

// Lấy tất cả danh mục
exports.getAll = async (req, res) => {
  try {
    const { is_active } = req.query;
    const where = {};
    
    if (is_active !== undefined) {
      where.is_active = is_active === 'true';
    }
    
    const categories = await NewsCategory.findAll({
      where,
      order: [['sort_order', 'ASC'], ['name', 'ASC']]
    });
    
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy danh mục theo id
exports.getById = async (req, res) => {
  try {
    const category = await NewsCategory.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Danh mục không tồn tại' });
    }
    res.json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cập nhật danh mục
exports.update = async (req, res) => {
  try {
    const category = await NewsCategory.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Danh mục không tồn tại' });
    }
    
    const { name, slug, description, is_active, sort_order } = req.body;
    const updateData = {};
    
    if (name !== undefined) updateData.name = name;
    if (slug !== undefined) updateData.slug = slug;
    if (description !== undefined) updateData.description = description;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (sort_order !== undefined) updateData.sort_order = sort_order;
    
    await category.update(updateData);
    res.json(category);
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Slug đã tồn tại' });
    }
    res.status(500).json({ message: err.message });
  }
};

// Xóa danh mục
exports.delete = async (req, res) => {
  try {
    const category = await NewsCategory.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Danh mục không tồn tại' });
    }
    
    // Kiểm tra xem có tin tức nào thuộc danh mục này không
    const newsCount = await News.count({ where: { category_id: category.id } });
    if (newsCount > 0) {
      return res.status(400).json({ 
        message: `Không thể xóa danh mục. Có ${newsCount} tin tức thuộc danh mục này.` 
      });
    }
    
    await category.destroy();
    res.json({ message: 'Đã xóa danh mục thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};





