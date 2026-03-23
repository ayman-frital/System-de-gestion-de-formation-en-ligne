const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  getUserProfile,
  updateUserProfile,
  changePassword,
  getAllUsers,
  updateUserRole,
} = require('../controllers/userController');

// Get current user profile
router.get('/profile', authenticateToken, getUserProfile);

// Update user profile
router.put('/profile', authenticateToken, updateUserProfile);

// Change password (current password required)
router.put('/profile/password', authenticateToken, changePassword);

// Get all users (admin only)
router.get('/', authenticateToken, authorizeRole('admin'), getAllUsers);

// Update user role (admin only)
router.put('/:id/role', authenticateToken, authorizeRole('admin'), updateUserRole);

module.exports = router;
