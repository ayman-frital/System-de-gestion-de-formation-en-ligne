/**
 * POST /api/upload/course-thumbnail (multipart field: file)
 * Returns a root-relative URL served from /uploads/...
 */
exports.uploadCourseThumbnail = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    const url = `/uploads/courses/${req.file.filename}`;
    res.status(200).json({ url, thumbnail: url });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
};

/**
 * POST /api/upload/avatar (multipart field: file)
 * Any authenticated user — returns root-relative URL under /uploads/avatars/...
 */
exports.uploadAvatar = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    const url = `/uploads/avatars/${req.file.filename}`;
    res.status(200).json({ url });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
};
