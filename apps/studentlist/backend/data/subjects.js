/**
 * Subject catalogs by track (MPC / MBIPC) and year (PUC1 / PUC2).
 * Year labels on the form: P1 → PUC 1, P2 → PUC 2.
 */

const SUBJECT_DB = {
  MPC: {
    PUC1: [
      { name: 'English', code: '25PEN101', type: 'Core 1', credits: 4 },
      { name: 'Mathematics', code: '25PMA102', type: 'Core 2', credits: 5 },
      { name: 'Physics', code: '25PPY103', type: 'Core 3', credits: 4 },
      { name: 'Chemistry', code: '25PCH104', type: 'Core 5', credits: 4 },
      { name: 'Telugu', code: '25PTE105', type: 'Core 7', credits: 3 },
      { name: 'Computer Programming', code: '25PCP106', type: 'Core 8', credits: 2 },
      { name: 'Elementary Biology', code: '25PEB107', type: 'Core 10', credits: 0 },
      { name: 'Physics Lab', code: '25PPY111', type: 'Core 4', credits: 1 },
      { name: 'Chemistry Lab', code: '25PCH112', type: 'Core 6', credits: 1 },
      { name: 'Computer Programming Lab', code: '25PCP113', type: 'Core 9', credits: 1 },
    ],
    PUC2: [
      { name: 'English', code: '25PEN201', type: 'Core 1', credits: 4 },
      { name: 'Mathematics', code: '25PMA202', type: 'Core 2', credits: 5 },
      { name: 'Physics', code: '25PPY203', type: 'Core 3', credits: 4 },
      { name: 'Chemistry', code: '25PCH204', type: 'Core 5', credits: 4 },
      { name: 'Telugu', code: '25PTE205', type: 'Core 7', credits: 3 },
      { name: 'Computer Programming', code: '25PCP206', type: 'Core 8', credits: 2 },
      { name: 'Elementary Biology', code: '25PEB207', type: 'Core 10', credits: 0 },
      { name: 'Physics Lab', code: '25PPY211', type: 'Core 4', credits: 1 },
      { name: 'Chemistry Lab', code: '25PCH212', type: 'Core 6', credits: 1 },
      { name: 'Computer Programming Lab', code: '25PCP213', type: 'Core 9', credits: 1 },
    ],
  },
  MBIPC: {
    PUC1: [
      { name: 'English', code: '25PEN101', type: 'Core 1', credits: 4 },
      { name: 'Mathematics', code: '25PMA102', type: 'Core 2', credits: 5 },
      { name: 'Physics', code: '25PPY103', type: 'Core 3', credits: 4 },
      { name: 'Chemistry', code: '25PCH104', type: 'Core 5', credits: 4 },
      { name: 'Telugu-1', code: '25PTE105', type: 'Core 7', credits: 3 },
      { name: 'Computer Programming', code: '25PCP106', type: 'Core 8', credits: 2 },
      { name: 'Biology', code: '25PBI107', type: 'Core 10', credits: 0 },
      { name: 'Physics Lab', code: '25PPY111', type: 'Core 4', credits: 1 },
      { name: 'Chemistry Lab', code: '25PCH112', type: 'Core 6', credits: 1 },
      { name: 'Computer Programming Lab', code: '25PCP113', type: 'Core 9', credits: 1 },
      { name: 'Biology Lab', code: '25PBI114', type: 'Core 11', credits: 1 },
    ],
    PUC2: [
      { name: 'English', code: '25PEN201', type: 'Core 1', credits: 4 },
      { name: 'Mathematics', code: '25PMA202', type: 'Core 2', credits: 5 },
      { name: 'Physics', code: '25PPY203', type: 'Core 3', credits: 4 },
      { name: 'Chemistry', code: '25PCH204', type: 'Core 5', credits: 4 },
      { name: 'Telugu-1', code: '25PTE205', type: 'Core 7', credits: 3 },
      { name: 'Computer Programming', code: '25PCP206', type: 'Core 8', credits: 2 },
      { name: 'Biology', code: '25PBE207', type: 'Core 10', credits: 0 },
      { name: 'Physics Lab', code: '25PPY211', type: 'Core 4', credits: 1 },
      { name: 'Chemistry Lab', code: '25PCH212', type: 'Core 6', credits: 1 },
      { name: 'Computer Programming Lab', code: '25PCP213', type: 'Core 9', credits: 1 },
      { name: 'Biology Lab', code: '25PBI214', type: 'Core 11', credits: 1 },
    ],
  },
};

const YEAR_TO_PUC = { P1: 'PUC1', P2: 'PUC2' };

/**
 * Resolve subjects for a student from stored year + track.
 * Falls back to MPC / PUC2 (current registration cycle).
 */
function getSubjectsForStudent(student) {
  const track = String(student.track || 'MPC').toUpperCase();
  const yearKey = String(student.year || 'P2').toUpperCase();
  const puc = YEAR_TO_PUC[yearKey] || 'PUC2';
  const catalog = SUBJECT_DB[track] || SUBJECT_DB.MPC;
  return catalog[puc] || catalog.PUC2;
}

function formatYearLabel(year) {
  const y = String(year || 'P2').toUpperCase();
  return y === 'P1' ? 'PUC 1' : 'PUC 2';
}

module.exports = {
  SUBJECT_DB,
  getSubjectsForStudent,
  formatYearLabel,
};
