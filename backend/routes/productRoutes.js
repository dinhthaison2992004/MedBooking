// routes/productRoutes.js
const express = require('express');
const router = express.Router();

// Mock products data for testing
const mockProducts = [
  {
    id: 1,
    name: 'Paracetamol 500mg',
    description: 'Pain relief medication',
    price: 15.99,
    stock: 100,
    image: null
  },
  {
    id: 2,
    name: 'Ibuprofen 400mg',
    description: 'Anti-inflammatory medication',
    price: 22.50,
    stock: 75,
    image: null
  },
  {
    id: 3,
    name: 'Vitamin C 1000mg',
    description: 'Immune system support',
    price: 18.75,
    stock: 50,
    image: null
  }
];

// GET /api/products - Get all products
router.get('/', (req, res) => {
  try {
    res.json(mockProducts);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/products/:id - Get product by ID
router.get('/:id', (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    const product = mockProducts.find(p => p.id === productId);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
