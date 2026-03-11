const LabPackage = require('../models/LabPackage');

// Get all lab packages
exports.getAllLabPackages = async (req, res) => {
  try {
    const { is_active } = req.query;
    const where = {};
    
    if (is_active !== undefined) {
      where.is_active = is_active === 'true';
    }
    
    const packages = await LabPackage.findAll({
      where,
      order: [['name', 'ASC']]
    });
    
    res.json(packages);
  } catch (err) {
    console.error('Get all lab packages error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get active lab packages
exports.getActiveLabPackages = async (req, res) => {
  try {
    const packages = await LabPackage.findAll({
      where: { is_active: true },
      order: [['name', 'ASC']]
    });
    
    res.json(packages);
  } catch (err) {
    console.error('Get active lab packages error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get lab package by ID
exports.getLabPackageById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate that id is a number
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid package ID' });
    }
    
    const package = await LabPackage.findByPk(id);
    
    if (!package) {
      return res.status(404).json({ message: 'Lab package not found' });
    }
    
    res.json(package);
  } catch (err) {
    console.error('Get lab package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Create new lab package
exports.createLabPackage = async (req, res) => {
  try {
    const { code, name, description, price, tests, is_active, show_on_home } = req.body;
    
    // Validate required fields
    if (!code || !name || !price || !tests) {
      return res.status(400).json({ message: 'Missing required fields: code, name, price, tests' });
    }
    
    // Validate tests array
    if (!Array.isArray(tests) || tests.length === 0) {
      return res.status(400).json({ message: 'Tests must be a non-empty array' });
    }
    
    // Check if code already exists
    const existingPackage = await LabPackage.findOne({ where: { code } });
    if (existingPackage) {
      return res.status(409).json({ message: 'Lab package code already exists' });
    }
    
    const newPackage = await LabPackage.create({
      code,
      name,
      description: description || null,
      price,
      tests,
      is_active: is_active !== undefined ? is_active : true,
      show_on_home: show_on_home !== undefined ? show_on_home : true
    });
    
    res.status(201).json(newPackage);
  } catch (err) {
    console.error('Create lab package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Update lab package
exports.updateLabPackage = async (req, res) => {
  try {
    const { id } = req.params;
    const { code, name, description, price, tests, is_active, show_on_home } = req.body;
    
    const package = await LabPackage.findByPk(id);
    if (!package) {
      return res.status(404).json({ message: 'Lab package not found' });
    }
    
    // Check if new code conflicts with existing package
    if (code && code !== package.code) {
      const existingPackage = await LabPackage.findOne({ where: { code } });
      if (existingPackage) {
        return res.status(409).json({ message: 'Lab package code already exists' });
      }
    }
    
    // Validate tests array if provided
    if (tests !== undefined) {
      if (!Array.isArray(tests)) {
        return res.status(400).json({ message: 'Tests must be an array' });
      }
    }
    
    // Update fields
    if (code !== undefined) package.code = code;
    if (name !== undefined) package.name = name;
    if (description !== undefined) package.description = description;
    if (price !== undefined) package.price = price;
    if (tests !== undefined) package.tests = tests;
    if (is_active !== undefined) package.is_active = is_active;
    if (show_on_home !== undefined) package.show_on_home = show_on_home;
    
    package.updated_at = new Date();
    await package.save();
    
    res.json(package);
  } catch (err) {
    console.error('Update lab package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Delete lab package
exports.deleteLabPackage = async (req, res) => {
  try {
    const { id } = req.params;
    
    const package = await LabPackage.findByPk(id);
    if (!package) {
      return res.status(404).json({ message: 'Lab package not found' });
    }
    
    await package.destroy();
    
    res.json({ message: 'Lab package deleted successfully' });
  } catch (err) {
    console.error('Delete lab package error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Soft delete (set is_active to false)
exports.deactivateLabPackage = async (req, res) => {
  try {
    const { id } = req.params;
    
    const package = await LabPackage.findByPk(id);
    if (!package) {
      return res.status(404).json({ message: 'Lab package not found' });
    }
    
    package.is_active = false;
    package.updated_at = new Date();
    await package.save();
    
    res.json(package);
  } catch (err) {
    console.error('Deactivate lab package error:', err);
    res.status(500).json({ message: err.message });
  }
};

