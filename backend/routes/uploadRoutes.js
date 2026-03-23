const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const upload = require('../middleware/courseImageUpload');
const avatarUpload = require('../middleware/avatarImageUpload');
const { uploadCourseThumbnail, uploadAvatar } = require('../controllers/uploadController');

router.post(
  '/course-thumbnail',
  authenticateToken,
  authorizeRole('instructor', 'admin'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Image must be 5MB or smaller' });
        }
        return res.status(400).json({ error: err.message || 'Upload failed' });
      }
      next();
    });
  },
  uploadCourseThumbnail
);

router.post(
  '/avatar',
  authenticateToken,
  (req, res, next) => {
    avatarUpload.single('file')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Image must be 5MB or smaller' });
        }
        return res.status(400).json({ error: err.message || 'Upload failed' });
      }
      next();
    });
  },
  uploadAvatar
);

module.exports = router;
