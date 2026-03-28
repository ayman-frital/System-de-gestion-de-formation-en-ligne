const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  submitContactMessage,
  listAdminContactMessages,
  markAdminContactMessageRead,
} = require('../controllers/contactController');

router.post('/', authenticateToken, submitContactMessage);

router.get('/admin/messages', authenticateToken, authorizeRole('admin'), listAdminContactMessages);
router.put('/admin/messages/:messageId/read', authenticateToken, authorizeRole('admin'), markAdminContactMessageRead);

module.exports = router;
