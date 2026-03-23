const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Course = require('../models/Course');
const mongoose = require('mongoose');
const { generateCertificatePdf } = require('../services/certificatePdf');

// Get all certificates for current user
exports.getMyCertificates = async (req, res) => {
  try {
    const userId = req.user.id;

    const certificates = await Certificate.find({ user: userId })
      .populate('course', 'title description category')
      .sort({ issuedAt: -1 });

    res.json({
      certificates: certificates.map((c) => ({
        _id: c._id,
        course: c.course,
        issuedAt: c.issuedAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching certificates:', error);
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
};

// Get one certificate for current user by course (to check if exists / get details)
exports.getCertificateByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const certificate = await Certificate.findOne({ user: userId, course: courseId }).populate({
      path: 'course',
      select: 'title description instructor',
      populate: { path: 'instructor', select: 'name' },
    });

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found. Complete the course to earn a certificate.' });
    }

    res.json({
      _id: certificate._id,
      course: certificate.course,
      issuedAt: certificate.issuedAt,
    });
  } catch (error) {
    console.error('Error fetching certificate:', error);
    res.status(500).json({ error: 'Failed to fetch certificate' });
  }
};

// Download certificate PDF for a course
exports.downloadCertificatePdf = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const certificate = await Certificate.findOne({ user: userId, course: courseId })
      .populate('user', 'name')
      .populate({
        path: 'course',
        select: 'title description instructor',
        populate: { path: 'instructor', select: 'name' },
      });

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found. Complete the course to earn a certificate.' });
    }

    const certId = String(certificate._id);
    const verifyBaseUrl =
      process.env.CERTIFICATE_VERIFY_BASE_URL ||
      process.env.FRONTEND_BASE_URL ||
      process.env.APP_BASE_URL ||
      `http://localhost:${process.env.PORT || 5000}`;
    const verifyUrl = `${verifyBaseUrl.replace(/\/$/, '')}/verify/certificate/${certId}`;

    const pdfBuffer = await generateCertificatePdf({
      userName: certificate.user.name,
      courseTitle: certificate.course.title,
      courseDescription: certificate.course.description,
      instructorName: certificate.course.instructor?.name,
      issuedAt: certificate.issuedAt,
      certificateId: certId,
      verifyUrl,
      platformName: process.env.PLATFORM_NAME || 'Skill Growth Foundation',
      logoPath: process.env.CERTIFICATE_LOGO_PATH,
      watermarkPath: process.env.CERTIFICATE_WATERMARK_PATH,
      signaturePath: process.env.CERTIFICATE_SIGNATURE_PATH,
    });

    const safeTitle = (certificate.course.title || 'Certificate').replace(/[^a-z0-9-_]/gi, '_').slice(0, 80);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_certificate.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating certificate PDF:', error);
    res.status(500).json({ error: 'Failed to generate certificate PDF' });
  }
};

// Public verification endpoint for QR and shared links
exports.verifyCertificatePublic = async (req, res) => {
  try {
    const { certificateId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(certificateId)) {
      return res.status(400).json({ valid: false, error: 'Invalid certificate id' });
    }

    const certificate = await Certificate.findById(certificateId)
      .populate('user', 'name')
      .populate({
        path: 'course',
        select: 'title instructor',
        populate: { path: 'instructor', select: 'name' },
      });

    if (!certificate) {
      return res.status(404).json({ valid: false, error: 'Certificate not found' });
    }

    res.json({
      valid: true,
      certificate: {
        id: certificate._id,
        issuedAt: certificate.issuedAt,
        learnerName: certificate.user?.name || 'Learner',
        courseTitle: certificate.course?.title || 'Course',
        instructorName: certificate.course?.instructor?.name || 'Course Instructor',
      },
    });
  } catch (error) {
    console.error('Error verifying certificate:', error);
    res.status(500).json({ valid: false, error: 'Failed to verify certificate' });
  }
};
