const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const News = sequelize.define('News', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  category_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'news_categories',
      key: 'id'
    },
    comment: 'ID danh mục'
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: 'Tiêu đề tin tức'
  },
  slug: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: 'URL slug'
  },
  summary: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Tóm tắt'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Nội dung tin tức'
  },
  image_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'Ảnh đại diện'
  },
  author_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    comment: 'ID người tạo'
  },
  views: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Số lượt xem'
  },
  is_published: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Đã xuất bản'
  },
  published_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Ngày xuất bản'
  },
  is_featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Tin nổi bật'
  }
}, {
  tableName: 'news',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['slug']
    }
  ]
});

module.exports = News;





