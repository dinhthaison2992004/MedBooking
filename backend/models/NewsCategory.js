const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const NewsCategory = sequelize.define('NewsCategory', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'Tên danh mục'
  },
  slug: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: 'URL slug'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Mô tả danh mục'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Trạng thái hoạt động'
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Thứ tự sắp xếp'
  }
}, {
  tableName: 'news_categories',
  timestamps: true,
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['slug']
    }
  ]
});

module.exports = NewsCategory;





