'use strict';

const path = require('path');
const PDFDocument = require('pdfkit');
const { getSubjectsForStudent, formatYearLabel } = require('../data/subjects');
const { ACADEMIC } = require('../constants/http');
const { logger } = require('../utils/logger');

const INSTRUCTIONS = [
  'I am aware that minimum of 75% attendance is necessary during the semester to appear in EST Examinations',
  'I am aware of all the academic regulations circulated to me earlier',
  'I am aware that my application for scholarship will be stalled if my attendance falls below 75%',
];

const LOGO_PATH = path.join(__dirname, '../assets/rgukt-logo.png');
const RED = '#b41e23';
const ORANGE = '#e07a2f';

function drawHeader(doc, margin, contentW) {
  let y = 18;
  const logoSize = 40;

  try {
    doc.image(LOGO_PATH, margin, y - 2, { width: logoSize, height: logoSize });
  } catch {
    // logo optional
  }

  const textX = margin + logoSize + 8;
  const textW = contentW - logoSize - 8;

  doc
    .font('Helvetica-Bold')
    .fontSize(11.5)
    .fillColor(RED)
    .text(ACADEMIC.UNIVERSITY, textX, y + 2, { align: 'center', width: textW });

  doc
    .font('Helvetica')
    .fontSize(7)
    .fillColor(RED)
    .text(ACADEMIC.ESTABLISHED, textX, doc.y + 2, { align: 'center', width: textW });

  y = Math.max(doc.y, y + logoSize) + 5;

  doc
    .moveTo(margin, y)
    .lineTo(margin + contentW, y)
    .strokeColor(ORANGE)
    .lineWidth(2)
    .stroke();

  return y + 7;
}

function drawStudentMeta(doc, student, y, margin, contentW) {
  const rowH = 16;
  const col1 = contentW * 0.36;
  const col2 = contentW * 0.64;
  const yearLabel = formatYearLabel(student.year);

  doc.rect(margin, y, contentW, rowH * 2).strokeColor('#000').lineWidth(0.7).stroke();
  doc.moveTo(margin + col1, y).lineTo(margin + col1, y + rowH * 2).stroke();
  doc.moveTo(margin, y + rowH).lineTo(margin + contentW, y + rowH).stroke();

  const writeCell = (label, value, x, cellY, width) => {
    doc.font('Helvetica').fontSize(9).fillColor('#000');
    doc.text(`${label} `, x + 5, cellY + 3.5, { continued: true, lineBreak: false });
    doc.font('Helvetica-Bold').text(String(value), { lineBreak: false, width: width - 10 });
  };

  writeCell('ID No.:', student.admission_number, margin, y, col1);

  let nameSize = 9;
  const nameValue = String(student.name || '');
  const labelW = doc.font('Helvetica').fontSize(9).widthOfString('Name of the Student: ');
  while (
    doc.font('Helvetica-Bold').fontSize(nameSize).widthOfString(nameValue) > col2 - 12 - labelW &&
    nameSize > 6.5
  ) {
    nameSize -= 0.5;
  }
  doc.font('Helvetica').fontSize(9).fillColor('#000');
  doc.text('Name of the Student: ', margin + col1 + 5, y + 3.5, {
    continued: true,
    lineBreak: false,
  });
  doc.font('Helvetica-Bold').fontSize(nameSize).text(nameValue, {
    lineBreak: false,
    width: col2 - 10,
  });

  writeCell('Department:', student.department || 'PUC', margin, y + rowH, col1);
  writeCell('Year:', yearLabel, margin + col1, y + rowH, col2);

  return y + rowH * 2 + 6;
}

function drawSubjectTable(doc, subjects, y, margin, contentW) {
  const tblRowH = 14;
  const colWidths = [contentW * 0.1, contentW * 0.58, contentW * 0.32];
  const headers = ['S.No', 'Name of the Subject', 'Subject Code'];

  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#000')
    .text('Registration Details:', margin, y, { underline: true });
  y = doc.y + 3;

  doc.rect(margin, y, contentW, tblRowH).strokeColor('#000').lineWidth(0.6).stroke();
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#000');
  let x = margin;
  headers.forEach((h, i) => {
    doc.text(h, x + 3, y + 3, {
      width: colWidths[i] - 6,
      align: i === 0 ? 'center' : 'left',
      lineBreak: false,
    });
    if (i < headers.length - 1) {
      doc.moveTo(x + colWidths[i], y).lineTo(x + colWidths[i], y + tblRowH).stroke();
    }
    x += colWidths[i];
  });
  y += tblRowH;

  doc.font('Helvetica').fontSize(8.5);
  subjects.forEach((subj, idx) => {
    doc.rect(margin, y, contentW, tblRowH).strokeColor('#000').lineWidth(0.5).stroke();
    x = margin;
    const cells = [String(idx + 1), subj.name, subj.code];
    cells.forEach((cell, ci) => {
      doc.fillColor('#000').text(cell, x + 3, y + 3, {
        width: colWidths[ci] - 6,
        align: ci === 0 ? 'center' : 'left',
        lineBreak: false,
      });
      if (ci < colWidths.length - 1) {
        doc.moveTo(x + colWidths[ci], y).lineTo(x + colWidths[ci], y + tblRowH).stroke();
      }
      x += colWidths[ci];
    });
    y += tblRowH;
  });

  return y + 5;
}

function drawInstructions(doc, y, margin, contentW) {
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor('#000')
    .text('Instructions:', margin, y, { underline: true });
  y = doc.y + 2;

  doc.font('Helvetica').fontSize(8);
  INSTRUCTIONS.forEach((line) => {
    doc.text(`• ${line}`, margin + 5, y, { width: contentW - 6, lineBreak: true });
    y = doc.y + 1;
  });

  return y;
}

function drawSignatures(doc, y, margin, contentW, sectionBottom) {
  // Push signatures toward the bottom of this copy's half to avoid empty page gap
  const sigTop = Math.max(y + 14, sectionBottom - 18);
  const labels = ['Student Signature', 'Faculty Advisor', 'Head of the Department'];
  const sigW = contentW / 3;

  labels.forEach((label, i) => {
    const sx = margin + sigW * i;
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor('#000')
      .text(label, sx, sigTop, {
        width: sigW,
        align: i === 0 ? 'left' : i === 1 ? 'center' : 'right',
        lineBreak: false,
      });
  });

  return sigTop + 12;
}

function drawCopyBlock(
  doc,
  student,
  subjects,
  startY,
  margin,
  contentW,
  copyKind,
  ayShort,
  sectionBottom
) {
  let y = startY;

  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .fillColor('#000')
    .text(`REGISTRATION FORM (${copyKind} COPY) - AY: ${ayShort}`, margin, y, {
      align: 'center',
      width: contentW,
    });
  y = doc.y + 5;

  y = drawStudentMeta(doc, student, y, margin, contentW);
  y = drawSubjectTable(doc, subjects, y, margin, contentW);
  y = drawInstructions(doc, y, margin, contentW);
  y = drawSignatures(doc, y, margin, contentW, sectionBottom);

  return y;
}

function drawDivider(doc, y, margin, contentW) {
  doc.save();
  doc.strokeColor('#888').lineWidth(0.7);
  doc.dash(1.5, { space: 2.5 });
  doc.moveTo(margin, y).lineTo(margin + contentW, y).stroke();
  doc.undash();
  doc.restore();
}

function streamRegistrationPdf(res, student, { academicYear } = {}) {
  return new Promise((resolve, reject) => {
    const subjects = getSubjectsForStudent(student);
    const ayFull = academicYear || '2026-27, Semester I';
    const ayShort = String(ayFull).split(',')[0].trim() || '2026-27';
    let settled = false;

    const settle = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };

    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `Registration Form - ${student.admission_number}`,
        Author: ACADEMIC.AUTHOR,
      },
    });

    doc.on('error', (err) => {
      logger.error('PDF stream error', { message: err.message });
      if (!res.headersSent) {
        settle(reject, err);
      } else {
        res.destroy(err);
        settle(reject, err);
      }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="reg-form-${student.admission_number}.pdf"`
    );
    res.setHeader('Cache-Control', 'no-store');

    doc.pipe(res);

    const margin = 34;
    const contentW = doc.page.width - margin * 2;
    const pageBottom = doc.page.height - 22;
    const midY = doc.page.height / 2;

    const headerEnd = drawHeader(doc, margin, contentW);

    // Office copy fills upper half; student copy fills lower half
    drawCopyBlock(
      doc,
      student,
      subjects,
      headerEnd,
      margin,
      contentW,
      'OFFICE',
      ayShort,
      midY - 18
    );

    drawDivider(doc, midY, margin, contentW);

    drawCopyBlock(
      doc,
      student,
      subjects,
      midY + 22,
      margin,
      contentW,
      'STUDENT',
      ayShort,
      pageBottom
    );

    doc.end();

    res.on('finish', () => settle(resolve, res.statusCode === 200));
    res.on('close', () => {
      if (!res.writableEnded) settle(resolve, false);
    });
  });
}

module.exports = { streamRegistrationPdf };
