'use strict';

/** Admission numbers: letter + 6 digits, e.g. O251349 */
const ADMISSION_RE = /^[A-Z]\d{6}$/;
const ADMISSION_HINT_RE = /^[A-Z]\d{0,6}$/;
const ADMISSION_FORMAT_MESSAGE =
  'Invalid student ID format. Expected e.g. O251349.';

module.exports = {
  ADMISSION_RE,
  ADMISSION_HINT_RE,
  ADMISSION_FORMAT_MESSAGE,
};
