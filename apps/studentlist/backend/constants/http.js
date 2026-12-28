'use strict';

const ACADEMIC = {
  UNIVERSITY: 'Rajiv Gandhi University of Knowledge Technologies - Ongole',
  ESTABLISHED:
    '(Established by the Govt. of Andhra Pradesh and recognized as per Section 2(f), 12(B) of UGC Act, 1956)',
  AUTHOR: 'RGUKT Ongole',
  ACCENT: '#e07a2f',
  HEADER_RED: '#b41e23',
};

const MESSAGES = {
  NOT_FOUND: 'No student record found for that ID.',
  FETCH_ERROR: 'Server error fetching student.',
  PDF_ERROR: 'Error generating PDF.',
  ROUTE_NOT_FOUND: 'Route not found.',
  ORIGIN_BLOCKED: 'Origin not allowed.',
  DB_UNAVAILABLE: 'Database temporarily unavailable. Please try again in a moment.',
  IDS_MISMATCH: 'Admission numbers do not match. Re-enter carefully.',
  DECLARATION_REQUIRED: 'You must confirm the declaration before submitting.',
  UPLOAD_TOKEN_REQUIRED:
    'Your upload session expired. Look up your admission number again, then submit.',
  UPLOAD_TOKEN_INVALID:
    'Your upload session is invalid. Look up your admission number again, then submit.',
  ALREADY_SUBMITTED:
    'A photo is already on file for this ID. Ask the exam cell to unlock if you need to replace it.',
  UPLOAD_NOT_CONFIGURED: 'Photo upload is temporarily unavailable.',
};

module.exports = { ACADEMIC, MESSAGES };
