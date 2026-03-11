const { News, NewsCategory, User, Profile } = require('../models');
const { Op } = require('sequelize');

// Tạo tin tức
exports.create = async (req, res) => {
  try {
    const { 
      category_id, 
      title, 
      slug, 
      summary, 
      content, 
      image_url, 
      is_published, 
      published_at,
      is_featured 
    } = req.body;
    
    const authorId = req.user?.id;
    
    // Kiểm tra category tồn tại
    const category = await NewsCategory.findByPk(category_id);
    if (!category) {
      return res.status(404).json({ message: 'Danh mục không tồn tại' });
    }
    
    // Tự động tạo slug nếu không có
    let finalSlug = slug || title.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    
    const news = await News.create({
      category_id,
      title,
      slug: finalSlug,
      summary: summary || null,
      content,
      image_url: image_url || null,
      author_id: authorId || null,
      is_published: is_published || false,
      published_at: is_published && published_at ? new Date(published_at) : null,
      is_featured: is_featured || false,
      views: 0
    });
    
    const newsWithRelations = await News.findByPk(news.id, {
      include: [
        { 
          model: NewsCategory, 
          as: 'category',
          attributes: ['id', 'name', 'slug'],
          required: false
        },
        { 
          model: User, 
          as: 'author',
          attributes: ['id'],
          required: false,
          include: [{ 
            model: Profile, 
            as: 'profile',
            attributes: ['full_name'],
            required: false
          }]
        }
      ]
    });
    
    res.status(201).json(newsWithRelations);
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Slug đã tồn tại' });
    }
    res.status(500).json({ message: err.message });
  }
};

// Lấy tất cả tin tức
exports.getAll = async (req, res) => {
  try {
    const { 
      category_id, 
      is_published, 
      is_featured,
      search,
      page = 1,
      limit = 20
    } = req.query;
    
    const where = {};
    
    if (category_id) {
      where.category_id = category_id;
    }
    
    if (is_published !== undefined) {
      where.is_published = is_published === 'true';
    }
    
    if (is_featured !== undefined) {
      where.is_featured = is_featured === 'true';
    }
    
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { summary: { [Op.like]: `%${search}%` } }
      ];
    }
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const { count, rows } = await News.findAndCountAll({
      where,
      include: [
        { 
          model: NewsCategory, 
          as: 'category', 
          attributes: ['id', 'name', 'slug'], 
          required: false 
        },
        { 
          model: User, 
          as: 'author',
          attributes: ['id'],
          required: false
        }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset,
      distinct: true,
      col: 'News.id'
    });
    
    // Load profiles for all authors in parallel
    const authorIds = [...new Set(rows
      .filter(news => news.author && news.author.id)
      .map(news => news.author.id))];
    
    if (authorIds.length > 0) {
      const profiles = await Profile.findAll({
        where: { user_id: { [Op.in]: authorIds } },
        attributes: ['user_id', 'full_name']
      });
      
      const profileMap = {};
      profiles.forEach(profile => {
        profileMap[profile.user_id] = profile;
      });
      
      // Attach profiles to authors
      rows.forEach(news => {
        if (news.author && news.author.id && profileMap[news.author.id]) {
          news.author.profile = profileMap[news.author.id];
        }
      });
    }
    
    res.json({
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Get all news error:', err);
    console.error('Error stack:', err.stack);
    res.status(500).json({ message: err.message, error: process.env.NODE_ENV === 'development' ? err.stack : undefined });
  }
};

// Lấy tin tức theo id
exports.getById = async (req, res) => {
  try {
    const news = await News.findByPk(req.params.id, {
      include: [
        { 
          model: NewsCategory, 
          as: 'category',
          attributes: ['id', 'name', 'slug'],
          required: false
        },
        { 
          model: User, 
          as: 'author',
          attributes: ['id'],
          required: false,
          include: [{ 
            model: Profile, 
            as: 'profile',
            attributes: ['full_name'],
            required: false
          }]
        }
      ]
    });
    
    if (!news) {
      return res.status(404).json({ message: 'Tin tức không tồn tại' });
    }
    
    // Tăng lượt xem nếu là public request
    if (req.query.track_view === 'true') {
      await news.increment('views');
    }
    
    res.json(news);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cập nhật tin tức
exports.update = async (req, res) => {
  try {
    const news = await News.findByPk(req.params.id);
    if (!news) {
      return res.status(404).json({ message: 'Tin tức không tồn tại' });
    }
    
    const { 
      category_id, 
      title, 
      slug, 
      summary, 
      content, 
      image_url, 
      is_published, 
      published_at,
      is_featured 
    } = req.body;
    
    const updateData = {};
    
    if (category_id !== undefined) {
      const category = await NewsCategory.findByPk(category_id);
      if (!category) {
        return res.status(404).json({ message: 'Danh mục không tồn tại' });
      }
      updateData.category_id = category_id;
    }
    
    if (title !== undefined) updateData.title = title;
    if (slug !== undefined) updateData.slug = slug;
    if (summary !== undefined) updateData.summary = summary;
    if (content !== undefined) updateData.content = content;
    if (image_url !== undefined) updateData.image_url = image_url;
    if (is_published !== undefined) {
      updateData.is_published = is_published;
      if (is_published && !news.published_at) {
        updateData.published_at = new Date();
      }
    }
    if (published_at !== undefined) updateData.published_at = published_at ? new Date(published_at) : null;
    if (is_featured !== undefined) updateData.is_featured = is_featured;
    
    await news.update(updateData);
    
    const updatedNews = await News.findByPk(news.id, {
      include: [
        { 
          model: NewsCategory, 
          as: 'category',
          attributes: ['id', 'name', 'slug'],
          required: false
        },
        { 
          model: User, 
          as: 'author',
          attributes: ['id'],
          required: false,
          include: [{ 
            model: Profile, 
            as: 'profile',
            attributes: ['full_name'],
            required: false
          }]
        }
      ]
    });
    
    res.json(updatedNews);
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Slug đã tồn tại' });
    }
    res.status(500).json({ message: err.message });
  }
};

// Xóa tin tức
exports.delete = async (req, res) => {
  try {
    const news = await News.findByPk(req.params.id);
    if (!news) {
      return res.status(404).json({ message: 'Tin tức không tồn tại' });
    }
    
    await news.destroy();
    res.json({ message: 'Đã xóa tin tức thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};





