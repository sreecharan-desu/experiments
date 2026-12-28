'use strict';

const path = require('path');
const PDFDocument = require('pdfkit');
const { examForStudent } = require('../data/hallTicketExam');
const { ACADEMIC } = require('../constants/http');
const { logger } = require('../utils/logger');

const INK = '#1a1a1a';
const LINE = '#2a2a2a';
const HAIRLINE = '#8d8d8d';
const LOGO_PATH = path.join(__dirname, '../assets/rgukt-letterhead-logo.png');
const COE_SIGNATURE_PATH = path.join(__dirname, '../assets/coe-signature.png');

function fitSize(doc, text, font, maxSize, minSize, width) {
  let size = maxSize;
  doc.font(font);
  while (size > minSize && doc.fontSize(size).widthOfString(text) > width) {
    size -= 0.25;
  }
  return size;
}

function drawCentered(doc, text, x, y, width, font, size, color) {
  doc.font(font).fontSize(size).fillColor(color);
  doc.text(text, x, y, { width, align: 'center', lineBreak: false });
}

function drawCopyKind(doc, copyKind, exam, x, y, width) {
  const kind = String(copyKind || 'Original');
  doc.font('Times-Bold').fontSize(11).fillColor(INK);
  doc.text(kind, x, y, { width, align: 'center', lineBreak: false });

  const branchLabel = 'Branch: ';
  doc.font('Times-Roman').fontSize(11);
  const labelW = doc.widthOfString(branchLabel);
  doc.font('Times-Bold').fontSize(11);
  const valueW = doc.widthOfString(exam.branch);
  const branchX = x + width - labelW - valueW;
  doc.font('Times-Roman').fontSize(11).fillColor(INK);
  doc.text(branchLabel, branchX, y, { lineBreak: false });
  doc.font('Times-Bold').text(exam.branch, branchX + labelW, y, { lineBreak: false });

  return y + 13;
}

function drawHeader(doc, exam, x, y, width, copyKind = 'Original') {
  let cursor = drawCopyKind(doc, copyKind, exam, x, y, width);

  const logoW = 28;
  const logoH = 34;
  const logoY = cursor;
  try {
    doc.image(LOGO_PATH, x, logoY, { fit: [logoW, logoH], align: 'center', valign: 'center' });
  } catch (error) {
    logger.error('Hall ticket logo missing', { message: error.message });
  }

  const textX = x + logoW + 8;
  const textW = width - logoW - 8;

  const uniSize = fitSize(doc, exam.university, 'Times-Bold', 9.5, 7.5, textW);
  drawCentered(doc, exam.university, textX, cursor, textW, 'Times-Bold', uniSize, INK);
  cursor += uniSize + 1.5;

  const estSize = fitSize(doc, exam.established, 'Times-Roman', 7.5, 6.5, textW);
  drawCentered(doc, exam.established, textX, cursor, textW, 'Times-Roman', estSize, INK);
  cursor += estSize + 1.5;

  const campusSize = fitSize(doc, exam.campus, 'Times-Bold', 8.5, 7, textW);
  drawCentered(doc, exam.campus, textX, cursor, textW, 'Times-Bold', campusSize, INK);
  cursor += campusSize + 2;

  doc.font('Times-Roman').fontSize(7.5).fillColor(INK);
  doc.text(`web: ${exam.web}`, textX, cursor, { lineBreak: false });
  const email = `Email: ${exam.email}`;
  const emailW = doc.widthOfString(email);
  doc.text(email, textX + textW - emailW, cursor, { lineBreak: false });
  cursor += 10;

  const ruleY = Math.max(cursor, logoY + logoH + 1);
  doc.save();
  doc.strokeColor(INK).lineWidth(1.15);
  doc.moveTo(x, ruleY).lineTo(x + width, ruleY).stroke();
  doc.restore();

  const titleY = ruleY + 5;
  const titleSize = fitSize(doc, exam.examTitle, 'Times-Bold', 8.2, 6.5, width);
  drawCentered(doc, exam.examTitle, x, titleY, width, 'Times-Bold', titleSize, INK);

  return titleY + titleSize + 4;
}

function drawTicketTitle(doc, x, y, width) {
  const text = 'HALL TICKET';
  const size = 12;
  const gap = 1.35;
  doc.font('Times-Bold').fontSize(size).fillColor(INK);
  const chars = text.split('');
  const textW = chars.reduce((sum, char) => sum + doc.widthOfString(char), 0);
  const total = textW + gap * (chars.length - 1);
  let cursor = x + (width - total) / 2;
  chars.forEach((char) => {
    doc.text(char, cursor, y, { lineBreak: false });
    cursor += doc.widthOfString(char) + gap;
  });
  const lineY = y + size + 1.5;
  doc.save();
  doc.strokeColor(INK).lineWidth(0.7);
  doc.moveTo(x + (width - total) / 2, lineY).lineTo(x + (width + total) / 2, lineY).stroke();
  doc.restore();
  return lineY + 6;
}

function imageSize(buffer) {
  if (!buffer || buffer.length < 24) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    if (length < 2) break;
    offset += 2 + length;
  }
  return null;
}

function drawIdentity(doc, student, exam, photo, x, y, width) {
  const photoW = 66;
  const photoH = 82;
  const textW = width - photoW - 14;
  const rows = [
    ['ID Number', String(student.admission_number || '')],
    ['Name of the Student', String(student.name || '').toUpperCase()],
    ['Branch', exam.branch],
    ['Year & Sem', exam.yearSem],
    ['Academic Year', exam.academicYear],
  ];

  const rowH = photoH / rows.length;
  const labelW = 112;
  rows.forEach((row, index) => {
    const rowY = y + index * rowH + (rowH - 10) / 2;
    doc.font('Times-Roman').fontSize(10).fillColor(INK);
    doc.text(row[0], x, rowY, { width: labelW, lineBreak: false });
    doc.text(':', x + labelW, rowY, { lineBreak: false });

    const valueSize = fitSize(doc, row[1], 'Times-Bold', 10, 7.5, textW - labelW - 16);
    doc.font('Times-Bold').fontSize(valueSize).fillColor(INK);
    doc.text(row[1], x + labelW + 12, rowY + (10 - valueSize) / 2, {
      width: textW - labelW - 16,
      lineBreak: false,
    });
  });

  const photoX = x + width - photoW;
  let photoSaved = false;
  try {
    const size = imageSize(photo);
    doc.save();
    photoSaved = true;
    doc.rect(photoX, y, photoW, photoH).clip();
    if (size && size.width > 0 && size.height > 0) {
      const scale = Math.max(photoW / size.width, photoH / size.height);
      const drawnW = size.width * scale;
      const drawnH = size.height * scale;
      doc.image(photo, photoX + (photoW - drawnW) / 2, y + (photoH - drawnH) / 2, {
        width: drawnW,
        height: drawnH,
      });
    } else {
      doc.image(photo, photoX, y, { fit: [photoW, photoH], align: 'center', valign: 'center' });
    }
    doc.restore();
    photoSaved = false;
  } catch (error) {
    if (photoSaved) doc.restore();
    logger.error('Hall ticket photo embed failed', { message: error.message });
  }

  doc.save();
  doc.lineWidth(0.8).strokeColor(LINE);
  doc.rect(photoX, y, photoW, photoH).stroke();
  doc.restore();

  return y + photoH + 5;
}

function drawTimings(doc, exam, x, y, width) {
  const label = `Examination Timings: ${exam.timings}`;
  const size = fitSize(doc, label, 'Times-Bold', 9, 7.5, width);
  doc.font('Times-Bold').fontSize(size).fillColor(INK);
  const textW = doc.widthOfString(label);
  const textX = x + (width - textW) / 2;
  doc.text(label, textX, y, { lineBreak: false });
  doc.save();
  doc.strokeColor(INK).lineWidth(0.55);
  doc.moveTo(textX, y + size + 1).lineTo(textX + textW, y + size + 1).stroke();
  doc.restore();
  return y + size + 5;
}

function drawTable(doc, subjects, x, y, width) {
  const cols = [width * 0.17, width * 0.18, width * 0.4, width * 0.25];
  const headers = ['Date', 'Subject Code', 'Subject Name', 'Invigilator Signature'];
  const headerH = subjects.length > 5 ? 14 : 16;
  const rowH = subjects.length > 5 ? 13.5 : 15.5;

  const drawRow = (cells, rowY, height, header) => {
    doc.save();
    doc.lineWidth(0.6).strokeColor(LINE);
    doc.rect(x, rowY, width, height).stroke();
    let cursor = x;
    cells.forEach((cell, index) => {
      if (index < cells.length - 1) {
        doc.moveTo(cursor + cols[index], rowY).lineTo(cursor + cols[index], rowY + height).stroke();
      }
      const font = header ? 'Times-Bold' : 'Times-Roman';
      const size = header ? 8.2 : Math.min(8.4, height - 5);
      doc.font(font).fontSize(size).fillColor(INK);
      doc.text(cell, cursor + 4, rowY + (height - size) / 2 - 0.4, {
        width: cols[index] - 8,
        align: header || index < 2 ? 'center' : 'left',
        lineBreak: false,
      });
      cursor += cols[index];
    });
    doc.restore();
  };

  drawRow(headers, y, headerH, true);
  let cursorY = y + headerH;
  subjects.forEach((subject) => {
    drawRow([subject.date || '', subject.code, subject.name, ''], cursorY, rowH, false);
    cursorY += rowH;
  });

  return cursorY;
}

function drawController(doc, x, y, width, { includeSignature = false } = {}) {
  const blockW = 196;
  const blockX = x + width - blockW;
  let lineY = y;

  if (includeSignature) {
    const sigH = 22;
    const sigW = 118;
    const sigX = blockX + blockW - sigW;
    try {
      doc.image(COE_SIGNATURE_PATH, sigX, y, {
        fit: [sigW, sigH],
        align: 'right',
        valign: 'bottom',
      });
    } catch (error) {
      logger.error('COE signature missing', { message: error.message });
    }
    lineY = y + sigH + 1;
  }

  doc.save();
  doc.strokeColor(INK).lineWidth(0.6);
  doc.moveTo(blockX + 36, lineY).lineTo(blockX + blockW, lineY).stroke();
  doc.restore();
  doc.font('Times-Roman').fontSize(7.5).fillColor(INK);
  doc.text('Controller of Examinations (i/c)', blockX, lineY + 3, {
    width: blockW,
    align: 'right',
    lineBreak: false,
  });
  return lineY + 13;
}

function drawCopy(doc, {
  student,
  photo,
  exam,
  startY,
  margin,
  contentW,
  includeCoeSignature,
  copyKind = 'Original',
}) {
  let y = drawHeader(doc, exam, margin, startY, contentW, copyKind);
  y = drawTicketTitle(doc, margin, y, contentW);
  y = drawIdentity(doc, student, exam, photo, margin, y, contentW);
  if (exam.timings) y = drawTimings(doc, exam, margin, y, contentW);
  y = drawTable(doc, exam.subjects, margin, y, contentW);
  return drawController(doc, margin, y + 10, contentW, {
    includeSignature: includeCoeSignature,
  });
}

function drawSeparator(doc, y, margin, contentW) {
  doc.save();
  doc.strokeColor(HAIRLINE).lineWidth(0.7);
  doc.dash(1.4, { space: 2.4 });
  doc.moveTo(margin, y - 2.5).lineTo(margin + contentW, y - 2.5).stroke();
  doc.moveTo(margin, y + 2.5).lineTo(margin + contentW, y + 2.5).stroke();
  doc.undash();
  doc.font('Helvetica').fontSize(6.5).fillColor(HAIRLINE);
  doc.text('✂  Cut here', margin, y - 2.2, {
    width: contentW,
    align: 'center',
    lineBreak: false,
  });
  doc.restore();
}

/**
 * Measure one copy height on a throwaway doc (same draw path as production).
 */
function measureCopyHeight(student, photo, exam, includeCoeSignature) {
  const probe = new PDFDocument({ size: 'A4', margin: 0 });
  const margin = 22;
  const contentW = probe.page.width - margin * 2;
  const endY = drawCopy(probe, {
    student,
    photo,
    exam,
    startY: 0,
    margin,
    contentW,
    includeCoeSignature,
    copyKind: 'Original',
  });
  try {
    probe.end();
  } catch {
    // discard
  }
  return endY;
}

function paintHallTicket(
  doc,
  student,
  { photo, exam, includeCoeSignature = false, measureCache } = {}
) {
  const ticket = exam || examForStudent(student);
  const marginX = 22;
  const contentW = doc.page.width - marginX * 2;
  const pageH = doc.page.height;
  const side = 18;
  const minGap = 28;

  // Same branch/exam layout shares copy height — skip probe docs on bulk print.
  const measureKey = `h:${String(ticket.branch || student.department || '').toUpperCase()}:${includeCoeSignature ? 1 : 0}:${ticket.subjects?.length || 0}`;
  let copyH;
  if (measureCache?.has(measureKey)) {
    copyH = measureCache.get(measureKey);
  } else {
    copyH = measureCopyHeight(student, photo, ticket, includeCoeSignature);
    if (measureCache) measureCache.set(measureKey, copyH);
  }
  const usable = pageH - side * 2;
  const half = usable / 2;

  let startY1;
  let startY2;
  let cutY;

  if (copyH + minGap / 2 <= half) {
    // Equal page halves: same-sized copies, cut line on the midline (no visual "squash").
    const pad = (half - copyH) / 2;
    startY1 = side + pad;
    startY2 = side + half + pad;
    cutY = side + half;
  } else {
    // Tall subject lists: keep identical copy size, only shrink the cut gap.
    startY1 = side;
    const gap = Math.max(minGap, usable - copyH * 2);
    startY2 = startY1 + copyH + gap;
    cutY = startY1 + copyH + gap / 2;
  }

  drawCopy(doc, {
    student,
    photo,
    exam: ticket,
    startY: startY1,
    margin: marginX,
    contentW,
    includeCoeSignature,
    copyKind: 'Original',
  });

  drawSeparator(doc, cutY, marginX, contentW);

  drawCopy(doc, {
    student,
    photo,
    exam: ticket,
    startY: startY2,
    margin: marginX,
    contentW,
    includeCoeSignature,
    copyKind: 'Duplicate',
  });
}

function createHallTicketDoc(student) {
  return new PDFDocument({
    size: 'A4',
    margin: 0,
    info: {
      Title: `Hall Ticket - ${student.admission_number}`,
      Author: ACADEMIC.AUTHOR,
    },
  });
}

/** Build hall ticket PDF. COE signature only when includeCoeSignature (admin downloads). */
function buildHallTicketPdfBuffer(student, { photo, exam, includeCoeSignature = false } = {}) {
  return new Promise((resolve, reject) => {
    const doc = createHallTicketDoc(student);
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    paintHallTicket(doc, student, { photo, exam, includeCoeSignature });
    doc.end();
  });
}

function streamHallTicketPdf(res, student, { photo, exam, includeCoeSignature = false } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const settle = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };

    const doc = createHallTicketDoc(student);

    doc.on('error', (err) => {
      logger.error('Hall ticket PDF error', { message: err.message });
      if (!res.headersSent) settle(reject, err);
      else {
        res.destroy(err);
        settle(reject, err);
      }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hall-ticket-${student.admission_number}.pdf"`
    );
    res.setHeader('Cache-Control', 'no-store');
    doc.pipe(res);

    paintHallTicket(doc, student, { photo, exam, includeCoeSignature });
    doc.end();
    res.on('finish', () => settle(resolve, res.statusCode === 200));
    res.on('close', () => {
      if (!res.writableEnded) settle(resolve, false);
    });
  });
}

module.exports = {
  streamHallTicketPdf,
  buildHallTicketPdfBuffer,
  paintHallTicket,
};
