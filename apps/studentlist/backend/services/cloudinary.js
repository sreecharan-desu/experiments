'use strict';

const crypto = require('crypto');
const { logger } = require('../utils/logger');

function fileType(buffer) {
  if (buffer[0] === 0x89 && buffer[1] === 0x50) {
    return { mime: 'image/png', ext: 'png' };
  }
  return { mime: 'image/jpeg', ext: 'jpg' };
}

function sign(params, apiSecret) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(payload + apiSecret).digest('hex');
}

async function uploadStudentPhoto(buffer, admissionNumber) {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error('Photo upload is not configured.');
    error.statusCode = 503;
    throw error;
  }

  const { mime, ext } = fileType(buffer);
  const timestamp = Math.round(Date.now() / 1000);
  // Unguessable object key (admission alone must not locate the CDN asset).
  const publicId = `hall-tickets/${admissionNumber}/${crypto.randomBytes(12).toString('hex')}`;
  const params = {
    public_id: publicId,
    timestamp,
  };

  const body = new FormData();
  body.append('file', new Blob([buffer], { type: mime }), `${admissionNumber}.${ext}`);
  body.append('api_key', apiKey);
  body.append('timestamp', String(timestamp));
  body.append('public_id', publicId);
  body.append('signature', sign(params, apiSecret));

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body,
  });
  const json = await response.json().catch(() => ({}));

  if (!response.ok || !json.secure_url) {
    logger.error('Cloudinary upload failed', {
      status: response.status,
      message: json?.error?.message || 'no secure_url',
    });
    const error = new Error('Could not save the photo. Try again.');
    error.statusCode = 502;
    throw error;
  }

  return { url: json.secure_url, publicId: json.public_id };
}

function cloudinaryAuth() {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error('Photo storage is not configured.');
    error.statusCode = 503;
    throw error;
  }

  return { cloudName, apiKey, apiSecret };
}

/**
 * Ask Cloudinary to build a ZIP of hall-ticket photos, then stream it.
 * Pass `publicIds` (e.g. hall-tickets/O230046) or omit for the whole folder.
 */
async function streamPhotoArchive(res, { publicIds, filename } = {}) {
  const { cloudName, apiKey, apiSecret } = cloudinaryAuth();
  const body = new URLSearchParams();
  body.set('mode', 'download');
  body.set('flatten_folders', 'true');
  body.set('resource_type', 'image');
  body.set('target_public_id', filename || 'hall-ticket-photos');

  if (publicIds?.length) {
    publicIds.forEach((id) => body.append('public_ids[]', id));
  } else {
    body.append('prefixes[]', 'hall-tickets');
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/generate_archive`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );

  if (!response.ok) {
    const errJson = await response.json().catch(() => ({}));
    logger.error('Cloudinary archive failed', {
      status: response.status,
      message: errJson?.error?.message || 'archive error',
    });
    const error = new Error(
      errJson?.error?.message || 'Could not build the photo ZIP. Try again.'
    );
    error.statusCode = 502;
    throw error;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const zipName = `${filename || 'hall-ticket-photos'}-${stamp}.zip`;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);

  const { Readable } = require('node:stream');
  if (!response.body) {
    const error = new Error('Could not build the photo ZIP. Empty response.');
    error.statusCode = 502;
    throw error;
  }
  const nodeStream = Readable.fromWeb(response.body);
  nodeStream.pipe(res);

  return new Promise((resolve, reject) => {
    nodeStream.on('error', reject);
    res.on('finish', () => resolve(true));
    res.on('error', reject);
  });
}

/** Extract Cloudinary public_id from a delivery URL stored in DownloadLog. */
function publicIdFromDeliveryUrl(url) {
  const raw = String(url || '');
  const match = raw.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?(?:\?|$)/i);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

module.exports = { uploadStudentPhoto, streamPhotoArchive, publicIdFromDeliveryUrl };
