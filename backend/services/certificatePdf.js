const PDFDocument = require('pdfkit');

/**
 * Generate a certificate PDF as a buffer.
 * @param {Object} options - { userName, courseTitle, issuedAt }
 * @returns {Promise<Buffer>}
 */
function generateCertificatePdf(options) {
  return new Promise((resolve, reject) => {
    const { userName, courseTitle, issuedAt } = options;
    const doc = new PDFDocument({ size: 'A4', margin: 60 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Decorative top border
    doc.rect(40, 40, 515, 716).lineWidth(2).stroke();

    // Title
    doc.fontSize(28).font('Helvetica-Bold').text('Certificate of Completion', { align: 'center' });
    doc.moveDown(1.5);

    doc.fontSize(14).font('Helvetica').text('This is to certify that', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(22).font('Helvetica-Bold').text(userName || 'Student', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(14).font('Helvetica').text('has successfully completed the course', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(18).font('Helvetica-Bold').text(courseTitle || 'Course', { align: 'center' });
    doc.moveDown(2);

    const dateStr = issuedAt ? new Date(issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : new Date().toLocaleDateString('en-US');
    doc.fontSize(12).font('Helvetica').text(`Issued on ${dateStr}`, { align: 'center' });

    doc.end();
  });
}

module.exports = { generateCertificatePdf };
