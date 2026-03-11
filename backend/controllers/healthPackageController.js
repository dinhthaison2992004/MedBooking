const HealthPackage = require('../models/HealthPackage');

// Get all health packages
exports.getAllHealthPackages = async (req, res) => {
  try {
    const { is_active } = req.query;
    const where = {};
    
    if (is_active !== undefined) {
      where.is_active = is_active === 'true';
    }
    
    const packages = await HealthPackage.findAll({
      where,
      order: [['name', 'ASC']]
    });
    
    res.json(packages);
  } catch (err) {
    console.error('Get all health packages error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get active health packages
exports.getActiveHealthPackages = async (req, res) => {
  try {
    const packages = await HealthPackage.findAll({
      where: { is_active: true },
      order: [['name', 'ASC']]
    });
    
    res.json(packages);
  } catch (err) {
    console.error('Get active health packages error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get health package by ID
exports.getHealthPackageById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate that id is a number
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid package ID' });
    }
    
    const package = await HealthPackage.findByPk(id);
    
    if (!package) {
      return res.status(404).json({ message: 'Health package not found' });
    }
    
    res.json(package);
  } catch (err) {
    console.error('Get health package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Create new health package
exports.createHealthPackage = async (req, res) => {
  try {
    const { name, description, price, services, is_active, show_on_home } = req.body;
    
    // Validate required fields
    if (!name || !price) {
      return res.status(400).json({ message: 'Missing required fields: name, price' });
    }
    
    // Validate services array if provided
    if (services !== undefined && !Array.isArray(services)) {
      return res.status(400).json({ message: 'Services must be an array' });
    }
    
    const newPackage = await HealthPackage.create({
      name,
      description: description || null,
      price,
      services: services || [],
      is_active: is_active !== undefined ? is_active : true,
      show_on_home: show_on_home !== undefined ? show_on_home : true
    });
    
    res.status(201).json(newPackage);
  } catch (err) {
    console.error('Create health package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Update health package
exports.updateHealthPackage = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, services, is_active, show_on_home } = req.body;
    
    const package = await HealthPackage.findByPk(id);
    if (!package) {
      return res.status(404).json({ message: 'Health package not found' });
    }
    
    // Validate services array if provided
    if (services !== undefined) {
      if (!Array.isArray(services)) {
        return res.status(400).json({ message: 'Services must be an array' });
      }
    }
    
    // Update fields
    if (name !== undefined) package.name = name;
    if (description !== undefined) package.description = description;
    if (price !== undefined) package.price = price;
    if (services !== undefined) package.services = services;
    if (is_active !== undefined) package.is_active = is_active;
    if (show_on_home !== undefined) package.show_on_home = show_on_home;
    
    package.updated_at = new Date();
    await package.save();
    
    res.json(package);
  } catch (err) {
    console.error('Update health package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Delete health package
exports.deleteHealthPackage = async (req, res) => {
  try {
    const { id } = req.params;
    
    const package = await HealthPackage.findByPk(id);
    if (!package) {
      return res.status(404).json({ message: 'Health package not found' });
    }
    
    await package.destroy();
    
    res.json({ message: 'Health package deleted successfully' });
  } catch (err) {
    console.error('Delete health package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Soft delete (set is_active to false)
exports.deactivateHealthPackage = async (req, res) => {
  try {
    const { id } = req.params;
    
    const package = await HealthPackage.findByPk(id);
    if (!package) {
      return res.status(404).json({ message: 'Health package not found' });
    }
    
    package.is_active = false;
    package.updated_at = new Date();
    await package.save();
    
    res.json(package);
  } catch (err) {
    console.error('Deactivate health package error:', err);
    res.status(500).json({ message: err.message });
  }
};

