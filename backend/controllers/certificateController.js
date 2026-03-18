const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Course = require('../models/Course');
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

    const certificate = await Certificate.findOne({ user: userId, course: courseId }).populate(
      'course',
      'title description'
    );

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
      .populate('course', 'title');

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found. Complete the course to earn a certificate.' });
    }

    const pdfBuffer = await generateCertificatePdf({
      userName: certificate.user.name,
      courseTitle: certificate.course.title,
      issuedAt: certificate.issuedAt,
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
