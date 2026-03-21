const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  getAllCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { getSubcategoryBySlug } = require('../controllers/subcategoryController');

// Public
router.get('/', getAllCategories);
// Nested first (more specific): get subcategory by category slug + subcategory slug
router.get('/:categorySlug/subcategories/:subcategorySlug', (req, res, next) => {
  req.params.slug = req.params.subcategorySlug;
  return getSubcategoryBySlug(req, res, next);
});
router.get('/:slug', getCategoryBySlug);

// Admin only
router.post('/', authenticateToken, authorizeRole('admin'), createCategory);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateCategory);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteCategory);

module.exports = router;
