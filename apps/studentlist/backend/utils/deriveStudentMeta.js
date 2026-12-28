'use strict';

/**
 * Derive year (P1/P2) and track (MPC/MBIPC) from admission / section.
 *
 * Academic Year 2026-27 registration:
 *   O25xxxx (2025 intake) → P2 / PUC2
 *   O24xxxx and earlier   → P2
 *   Section Kappa1        → MBIPC (Biology + Biology Lab)
 *   All other sections    → MPC
 */

function deriveYear(admissionNumber) {
  const idYear = String(admissionNumber || '').slice(1, 3);
  // Current registration cycle is PUC2 for the active cohort
  if (idYear === '25' || idYear === '24') return 'P2';
  const n = Number(idYear);
  if (!Number.isNaN(n) && n <= 25) return 'P2';
  return 'P2';
}

function deriveTrack(record, defaultTrack = 'MPC') {
  const explicit = String(record?.track || '').trim().toUpperCase();
  if (explicit === 'MPC' || explicit === 'MBIPC') return explicit;

  const section = String(record?.section || '').trim().toUpperCase();
  // Only Kappa1 is MBIPC at Ongole for this registration cycle
  if (section === 'KAPPA1') return 'MBIPC';
  if (section.includes('MBIPC') || section.includes('MBI')) return 'MBIPC';

  const fallback = String(defaultTrack || 'MPC').toUpperCase();
  return fallback === 'MBIPC' ? 'MBIPC' : 'MPC';
}

module.exports = { deriveYear, deriveTrack };
