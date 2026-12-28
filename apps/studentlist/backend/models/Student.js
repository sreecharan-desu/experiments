const mongoose = require('mongoose');

/**
 * Student Schema — RGUKT Ongole registration records.
 * year: P1/P2 derived from admission cohort (O25→P2 for AY 2026-27)
 * track: MPC | MBIPC — drives subject catalog on the PDF
 */
const studentSchema = new mongoose.Schema(
  {
    s_no: {
      type: Number,
    },
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      uppercase: true,
    },
    gender: {
      type: String,
      enum: ['M', 'F', 'm', 'f'],
      trim: true,
    },
    admission_number: {
      type: String,
      required: [true, 'Admission number is required'],
      trim: true,
      uppercase: true,
    },
    section: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      default: 'PUC',
    },
    year: {
      type: String,
      enum: ['P1', 'P2'],
      default: 'P2',
    },
    track: {
      type: String,
      enum: ['MPC', 'MBIPC'],
      default: 'MPC',
      uppercase: true,
    },
  },
  {
    timestamps: true,
  }
);

// GET /api/students/:id — equality lookup must hit this unique index.
studentSchema.index(
  { admission_number: 1 },
  { unique: true, name: 'student_by_admission' }
);
studentSchema.index({ section: 1 }, { name: 'student_by_section' });
studentSchema.index({ department: 1, section: 1 }, { name: 'student_by_dept_section' });

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
