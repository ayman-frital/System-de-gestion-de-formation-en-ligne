const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  getSubcategoryBySlug,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} = require('../controllers/subcategoryController');

// Public: get subcategory by slug (first match if slug is not globally unique)
router.get('/:slug', getSubcategoryBySlug);

// Admin only
router.post('/', authenticateToken, authorizeRole('admin'), createSubcategory);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateSubcategory);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteSubcategory);

module.exports = router;
