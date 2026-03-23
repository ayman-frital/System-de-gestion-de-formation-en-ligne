const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

function loadAssetBuffer(assetPath) {
  if (!assetPath || typeof assetPath !== 'string') return null;
  const normalized = assetPath.trim();
  if (!normalized) return null;

  const resolvedPath = path.isAbsolute(normalized)
    ? normalized
    : path.resolve(process.cwd(), normalized);

  try {
    if (!fs.existsSync(resolvedPath)) return null;
    return fs.readFileSync(resolvedPath);
  } catch (_) {
    return null;
  }
}

function dataUrlToBuffer(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const parts = dataUrl.split(',');
  if (parts.length < 2) return null;
  return Buffer.from(parts[1], 'base64');
}

/**
 * Generate a certificate PDF as a buffer.
 * @param {Object} options - { userName, courseTitle, courseDescription, instructorName, issuedAt, certificateId, verifyUrl, platformName, logoPath, watermarkPath, signaturePath }
 * @returns {Promise<Buffer>}
 */
function generateCertificatePdf(options) {
  return new Promise((resolve, reject) => {
    (async () => {
      const {
        userName,
        courseTitle,
        courseDescription,
        instructorName,
        issuedAt,
        certificateId,
        verifyUrl,
        platformName,
        logoPath,
        watermarkPath,
        signaturePath,
      } = options || {};

      const doc = new PDFDocument({ size: 'A4', margin: 42 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const indigo = '#4f46e5';
      const slate900 = '#0f172a';
      const slate600 = '#475569';
      const slate500 = '#64748b';
      const borderSoft = '#c7d2fe';
      const borderStrong = '#818cf8';
      const centerX = pageWidth / 2;
      const issuedDate = issuedAt
        ? new Date(issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      const certCode = certificateId
        ? `SGF-${String(certificateId).slice(-8).toUpperCase()}`
        : `SGF-${Date.now().toString().slice(-8)}`;

      const logoBuffer = loadAssetBuffer(logoPath);
      const watermarkBuffer = loadAssetBuffer(watermarkPath);
      const signatureBuffer = loadAssetBuffer(signaturePath);
      let qrBuffer = null;
      if (verifyUrl) {
        try {
          const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
            width: 220,
            margin: 0,
            errorCorrectionLevel: 'M',
            color: { dark: '#312e81', light: '#ffffff' },
          });
          qrBuffer = dataUrlToBuffer(qrDataUrl);
        } catch (_) {
          qrBuffer = null;
        }
      }

      // Background
      doc.save();
      doc.rect(0, 0, pageWidth, pageHeight).fill('#f8fafc');
      doc.restore();

      // Optional watermark image
      if (watermarkBuffer) {
        doc.save();
        doc.opacity(0.06);
        doc.image(watermarkBuffer, centerX - 130, pageHeight / 2 - 130, {
          fit: [260, 260],
          align: 'center',
          valign: 'center',
        });
        doc.restore();
      }

      // Double decorative border
      doc.save();
      doc.lineWidth(2.2).strokeColor(borderStrong).rect(24, 24, pageWidth - 48, pageHeight - 48).stroke();
      doc.lineWidth(0.9).strokeColor(borderSoft).rect(34, 34, pageWidth - 68, pageHeight - 68).stroke();
      doc.restore();

      // Corner accent lines
      const c = 28;
      const l = 34;
      doc.save();
      doc.lineWidth(1.3).strokeColor(borderStrong);
      doc.moveTo(c, c + l).lineTo(c, c).lineTo(c + l, c).stroke();
      doc.moveTo(pageWidth - c - l, c).lineTo(pageWidth - c, c).lineTo(pageWidth - c, c + l).stroke();
      doc.moveTo(c, pageHeight - c - l).lineTo(c, pageHeight - c).lineTo(c + l, pageHeight - c).stroke();
      doc.moveTo(pageWidth - c - l, pageHeight - c).lineTo(pageWidth - c, pageHeight - c).lineTo(pageWidth - c, pageHeight - c - l).stroke();
      doc.restore();

      // Header with logo block + branding
      const headerTop = 58;
      if (logoBuffer) {
        doc.save();
        doc.roundedRect(62, headerTop, 38, 38, 8).fill('#eef2ff');
        doc.image(logoBuffer, 62, headerTop, { fit: [38, 38], align: 'center', valign: 'center' });
        doc.restore();
      } else {
        doc.save();
        doc.roundedRect(62, headerTop, 38, 38, 8).fill(indigo);
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(12).text('SGF', 62, headerTop + 12, {
          width: 38,
          align: 'center',
        });
        doc.restore();
      }

      doc.fillColor(indigo).font('Helvetica-Bold').fontSize(10).text('LEARNING PLATFORM', 112, headerTop + 6, {
        characterSpacing: 1.4,
      });
      doc.fillColor(slate900).font('Helvetica-Bold').fontSize(15).text(platformName || 'Skill Growth Foundation', 112, headerTop + 20);

      doc.fillColor(slate500).font('Helvetica-Bold').fontSize(8).text('CERTIFICATE ID', pageWidth - 190, headerTop + 6, {
        width: 128,
        align: 'right',
        characterSpacing: 1.2,
      });
      doc.fillColor(slate900).font('Helvetica-Bold').fontSize(10).text(certCode, pageWidth - 190, headerTop + 20, {
        width: 128,
        align: 'right',
      });

      // Main title and learner name
      let y = 155;
      doc.fillColor(indigo).font('Helvetica-Bold').fontSize(10).text('OFFICIAL CREDENTIAL', 0, y, {
        align: 'center',
        characterSpacing: 2.1,
      });
      y += 28;

      doc.fillColor(slate900).font('Times-Bold').fontSize(41).text('Certificate of Completion', 0, y, {
        align: 'center',
      });
      y += 72;

      doc.fillColor(slate500).font('Helvetica-Bold').fontSize(10).text('PRESENTED TO', 0, y, {
        align: 'center',
        characterSpacing: 2,
      });
      y += 20;

      doc.fillColor(indigo).font('Times-Bold').fontSize(44).text(userName || 'Learner Name', 70, y, {
        align: 'center',
        width: pageWidth - 140,
        lineBreak: false,
      });
      y += 52;

      doc.strokeColor(borderSoft).lineWidth(1).moveTo(centerX - 145, y).lineTo(centerX + 145, y).stroke();
      y += 24;

      doc.fillColor(slate600).font('Helvetica').fontSize(13).text('for successfully completing the course', 0, y, {
        align: 'center',
      });
      y += 22;

      doc.fillColor(slate900).font('Times-Italic').fontSize(27).text(courseTitle || 'Course Title', 82, y, {
        align: 'center',
        width: pageWidth - 164,
      });
      y += 45;

      const summary =
        courseDescription ||
        'This certificate is awarded in recognition of commitment, consistency, and demonstrated proficiency throughout the learning program.';
      doc.fillColor(slate600).font('Helvetica').fontSize(11).text(summary, 92, y, {
        align: 'center',
        width: pageWidth - 184,
        lineGap: 2.5,
      });

      // Footer
      const footerY = pageHeight - 178;
      doc.strokeColor('#dbeafe').lineWidth(1).moveTo(72, footerY - 14).lineTo(pageWidth - 72, footerY - 14).stroke();

      doc.fillColor(slate500).font('Helvetica-Bold').fontSize(9).text('DATE ISSUED', 72, footerY, {
        characterSpacing: 1.4,
      });
      doc.fillColor(slate900).font('Times-Bold').fontSize(16).text(issuedDate, 72, footerY + 14);
      doc.strokeColor('#94a3b8').lineWidth(1).moveTo(72, footerY + 56).lineTo(228, footerY + 56).stroke();

      doc.fillColor(slate500).font('Helvetica-Bold').fontSize(9).text('AUTHORIZED SIGNATURE', pageWidth - 252, footerY, {
        width: 180,
        align: 'left',
        characterSpacing: 1.3,
      });
      doc.strokeColor('#94a3b8').lineWidth(1).moveTo(pageWidth - 252, footerY + 36).lineTo(pageWidth - 72, footerY + 36).stroke();
      if (signatureBuffer) {
        doc.image(signatureBuffer, pageWidth - 232, footerY + 10, { fit: [140, 32], align: 'center', valign: 'center' });
      } else {
        doc.fillColor(slate600).font('Times-Italic').fontSize(18).text('Signature', pageWidth - 252, footerY + 18, {
          width: 180,
          align: 'center',
        });
      }
      doc.fillColor(slate900).font('Helvetica-Bold').fontSize(11).text(instructorName || 'Course Instructor', pageWidth - 252, footerY + 44, {
        width: 180,
        align: 'center',
      });
      doc.fillColor(slate500).font('Helvetica').fontSize(9).text('Lead Instructor', pageWidth - 252, footerY + 58, {
        width: 180,
        align: 'center',
      });

      // QR verification block
      if (qrBuffer) {
        const qrX = 72;
        const qrY = pageHeight - 128;
        doc.save();
        doc.roundedRect(qrX - 8, qrY - 8, 78, 78, 6).fill('#ffffff');
        doc.lineWidth(1).strokeColor(borderSoft).roundedRect(qrX - 8, qrY - 8, 78, 78, 6).stroke();
        doc.image(qrBuffer, qrX, qrY, { fit: [62, 62], align: 'center', valign: 'center' });
        doc.restore();
        doc.fillColor(slate500).font('Helvetica').fontSize(8).text('Scan to verify', qrX - 6, qrY + 66, { width: 76, align: 'center' });
      }

      // Badge / seal
      const badgeX = pageWidth - 108;
      const badgeY = pageHeight - 94;
      doc.save();
      doc.circle(badgeX, badgeY, 36).fill('#eef2ff');
      doc.circle(badgeX, badgeY, 36).lineWidth(2.4).stroke(borderStrong);
      doc.circle(badgeX, badgeY, 28).lineWidth(0.9).stroke(borderSoft);
      doc.fillColor(indigo).font('Helvetica-Bold').fontSize(8).text('VERIFIED', badgeX - 22, badgeY - 11, {
        width: 44,
        align: 'center',
        characterSpacing: 0.8,
      });
      doc.fillColor('#312e81').font('Helvetica-Bold').fontSize(8).text('SGF SEAL', badgeX - 22, badgeY + 2, {
        width: 44,
        align: 'center',
      });
      doc.restore();

      doc.end();
    })().catch(reject);
  });
}

module.exports = { generateCertificatePdf };
