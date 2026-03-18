const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const { getUserProfile, updateUserProfile, getAllUsers } = require('../controllers/userController');

// Get current user profile
router.get('/profile', authenticateToken, getUserProfile);

// Update user profile
router.put('/profile', authenticateToken, updateUserProfile);

// Get all users (admin only)
router.get('/', authenticateToken, authorizeRole('admin'), getAllUsers);

module.exports = router;
