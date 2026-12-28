'use strict';

/**
 * Read the passport photo (+ text fields) from a multipart submit request.
 * Bytes stay in memory until they are sent to Cloudinary.
 */
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

function fail(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function readRequestBuffer(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(fail('Photo must be under 2 MB.', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function isJpeg(file) {
  return file.length > 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff;
}

function isPng(file) {
  return (
    file.length > 8 &&
    file[0] === 0x89 &&
    file[1] === 0x50 &&
    file[2] === 0x4e &&
    file[3] === 0x47
  );
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType || '');
  if (!match) throw fail('Choose a JPG or PNG photo.', 400);

  const boundary = `--${match[1] || match[2]}`;
  const parts = buffer.toString('latin1').split(boundary);
  const fields = {};
  let photo = null;

  for (const part of parts) {
    const nameMatch = /name="([^"]+)"/i.exec(part);
    if (!nameMatch) continue;
    const name = nameMatch[1];

    const splitAt = part.indexOf('\r\n\r\n');
    if (splitAt < 0) continue;

    let body = part.slice(splitAt + 4);
    if (body.endsWith('\r\n')) body = body.slice(0, -2);
    if (body.endsWith('--')) body = body.slice(0, -2);
    if (body.endsWith('\r\n')) body = body.slice(0, -2);

    if (name === 'photo') {
      const file = Buffer.from(body, 'latin1');
      if (!file.length) throw fail('Choose a JPG or PNG photo.', 400);
      if (!isJpeg(file) && !isPng(file)) throw fail('Photo must be a JPG or PNG.', 400);
      photo = file;
      continue;
    }

    // Text fields (confirmId, declaration, …)
    fields[name] = Buffer.from(body, 'latin1').toString('utf8').trim();
  }

  if (!photo) throw fail('Choose a JPG or PNG photo.', 400);
  return { photo, fields };
}

async function readPhotoField(req) {
  const buffer = await readRequestBuffer(req, MAX_PHOTO_BYTES + 64 * 1024);
  const { photo } = parseMultipart(buffer, req.headers['content-type']);
  return photo;
}

async function readPhotoSubmission(req) {
  const buffer = await readRequestBuffer(req, MAX_PHOTO_BYTES + 64 * 1024);
  return parseMultipart(buffer, req.headers['content-type']);
}

module.exports = { readPhotoField, readPhotoSubmission };
