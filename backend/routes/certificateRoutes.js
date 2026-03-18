const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getMyCertificates,
  getCertificateByCourse,
  downloadCertificatePdf,
} = require('../controllers/certificateController');

// All certificate routes require authentication
router.get('/my-certificates', authenticateToken, getMyCertificates);
router.get('/course/:courseId', authenticateToken, getCertificateByCourse);
router.get('/course/:courseId/download', authenticateToken, downloadCertificatePdf);

module.exports = router;
