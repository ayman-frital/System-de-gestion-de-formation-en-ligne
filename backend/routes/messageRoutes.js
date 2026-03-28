const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  listConversations,
  getThread,
  sendMessage,
  markRead,
  searchStudents,
  deleteMessage,
} = require('../controllers/messageController');

router.use(authenticateToken, authorizeRole('student'));

router.get('/conversations', listConversations);
router.get('/students/search', searchStudents);
router.get('/with/:userId', getThread);
router.post('/with/:userId/read', markRead);
router.post('/', sendMessage);
router.delete('/:messageId', deleteMessage);

module.exports = router;
