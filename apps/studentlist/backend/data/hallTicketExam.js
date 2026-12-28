'use strict';

/**
 * E2 SEM1 (O23 batch) hall ticket, academic year 2026-27.
 * Subjects/dates sourced from E2 SEM 1 (O23 BATCH) STUDENT DATA.xlsx
 */
const EXAM_BASE = {
  university: 'RAJIV GANDHI UNIVERSITY OF KNOWLEDGE TECHNOLOGIES - AP',
  established: '(Established through Act 18 of 2008 by the Government of AP)',
  campus: 'ONGOLE CAMPUS, Ongole, Prakasam District - 523 225',
  web: 'www.rguktong.ac.in',
  email: 'director@rguktong.ac.in',
  examTitle: 'E2 (O23 Batch) SEM1 End Semester Regular Examinations',
  yearSem: 'E2 SEM1',
  academicYear: '2026-27',
  timings: '09.30 AM to 12.30 PM',
};

const SUBJECTS_BY_BRANCH = {
  "AI & ML": [
    {
      "code": "25MA2106",
      "name": "Mathematical and Statistical Foundation",
      "date": "17-11-2026"
    },
    {
      "code": "25AI2101",
      "name": "Design & Analysis of Algorithms",
      "date": "19-11-2026"
    },
    {
      "code": "25AI2102",
      "name": "Database Management Systems",
      "date": "21-11-2026"
    },
    {
      "code": "25AI2103",
      "name": "Automata Theory and Compiler Design",
      "date": "24-11-2026"
    }
  ],
  "CE": [
    {
      "code": "23CE2101",
      "name": "Building Materials and Construction",
      "date": "17-11-2026"
    },
    {
      "code": "23CE2102",
      "name": "Concrete Technology",
      "date": "19-11-2026"
    },
    {
      "code": "23CE2103",
      "name": "Mechanics of Fluids",
      "date": "21-11-2026"
    },
    {
      "code": "23CE2104",
      "name": "Mechanics of Materials",
      "date": "24-11-2026"
    },
    {
      "code": "23CE2105",
      "name": "Surveying",
      "date": "26-11-2026"
    },
    {
      "code": "23BM2101",
      "name": "Managerial Economics and Financial Analysis",
      "date": "28-11-2026"
    },
    {
      "code": "23HS2102",
      "name": "Indian Constitution",
      "date": "30-11-2026"
    }
  ],
  "CS": [
    {
      "code": "23MA2102",
      "name": "Probability & Statistics",
      "date": "17-11-2026"
    },
    {
      "code": "23CS2101",
      "name": "Design & Analysis Algorithms",
      "date": "19-11-2026"
    },
    {
      "code": "23CS2102",
      "name": "Database Management Systems",
      "date": "21-11-2026"
    },
    {
      "code": "23CS2103",
      "name": "Formal Languages & Automata Theory",
      "date": "24-11-2026"
    },
    {
      "code": "23EC2109",
      "name": "Digital Logic Design",
      "date": "26-11-2026"
    }
  ],
  "ECE": [
    {
      "code": "23MA2101",
      "name": "Probability & Random Variables",
      "date": "17-11-2026"
    },
    {
      "code": "23EC2101",
      "name": "Analog Electronic Circuits",
      "date": "19-11-2026"
    },
    {
      "code": "23EC2103",
      "name": "Digital Signal Processing",
      "date": "21-11-2026"
    },
    {
      "code": "23EE2102",
      "name": "Control Systems",
      "date": "24-11-2026"
    },
    {
      "code": "23EC2102",
      "name": "Digital Logic Design",
      "date": "26-11-2026"
    }
  ],
  "EEE": [
    {
      "code": "23MA2101",
      "name": "Probability & Random Variables",
      "date": "17-11-2026"
    },
    {
      "code": "23EC2101",
      "name": "Analog Electronic Circuits",
      "date": "19-11-2026"
    },
    {
      "code": "23EE2101",
      "name": "Electrical Machines",
      "date": "21-11-2026"
    },
    {
      "code": "23EC2103",
      "name": "Signals & Systems",
      "date": "24-11-2026"
    },
    {
      "code": "23CS2181",
      "name": "Object Oriented Programming",
      "date": "26-11-2026"
    }
  ],
  "ME": [
    {
      "code": "23MA2103",
      "name": "Transform Calculus",
      "date": "17-11-2026"
    },
    {
      "code": "23ME2101",
      "name": "Kinematics of Machinery",
      "date": "19-11-2026"
    },
    {
      "code": "23ME2102",
      "name": "Thermodynamics",
      "date": "21-11-2026"
    },
    {
      "code": "23ME2103",
      "name": "Mechanics of Solids",
      "date": "24-11-2026"
    },
    {
      "code": "23ME2104",
      "name": "Manufacturing Processes",
      "date": "26-11-2026"
    }
  ],
  "CSE": [
    {
      "code": "23MA2102",
      "name": "Probability & Statistics",
      "date": "17-11-2026"
    },
    {
      "code": "23CS2101",
      "name": "Design & Analysis Algorithms",
      "date": "19-11-2026"
    },
    {
      "code": "23CS2102",
      "name": "Database Management Systems",
      "date": "21-11-2026"
    },
    {
      "code": "23CS2103",
      "name": "Formal Languages & Automata Theory",
      "date": "24-11-2026"
    },
    {
      "code": "23EC2109",
      "name": "Digital Logic Design",
      "date": "26-11-2026"
    }
  ]
};

function examForStudent(student) {
  const branch = String(student.department || student.branch || '').trim();
  const normalized = branch.toUpperCase() === 'CS' ? 'CSE' : branch;
  const subjects = SUBJECTS_BY_BRANCH[normalized] || SUBJECTS_BY_BRANCH[branch];
  if (!subjects) {
    const error = new Error('No hall ticket subjects for this branch.');
    error.statusCode = 400;
    throw error;
  }
  return {
    ...EXAM_BASE,
    branch: normalized === 'CSE' ? 'CSE' : branch,
    subjects: subjects.map((subject) => ({
      code: subject.code,
      name: subject.name,
      date: subject.date || '',
    })),
  };
}

module.exports = { EXAM_BASE, SUBJECTS_BY_BRANCH, examForStudent };
