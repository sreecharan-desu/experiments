const mongoose = require('mongoose');

/**
 * DownloadLog — hall-ticket photo submissions (and legacy registration downloads).
 * Partial indexes cover rows with a non-empty photo_url (the admin hall-ticket view).
 * One photo-submission row per admission number (unique partial index).
 */
const downloadLogSchema = new mongoose.Schema(
  {
    admission_number: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    student_name: {
      type: String,
    },
    section: {
      type: String,
    },
    downloaded_at: {
      type: Date,
      default: Date.now,
    },
    ip_address: {
      type: String,
    },
    photo_url: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const hallTicketPhotos = { photo_url: { $gt: '' } };

downloadLogSchema.index({ admission_number: 1 });
downloadLogSchema.index({ downloaded_at: -1 });

downloadLogSchema.index(
  { admission_number: 1 },
  {
    unique: true,
    name: 'ht_photos_unique_admission',
    partialFilterExpression: hallTicketPhotos,
  }
);
downloadLogSchema.index(
  { downloaded_at: -1 },
  { name: 'ht_photos_by_date', partialFilterExpression: hallTicketPhotos }
);
downloadLogSchema.index(
  { section: 1, downloaded_at: -1 },
  { name: 'ht_photos_by_section', partialFilterExpression: hallTicketPhotos }
);
downloadLogSchema.index(
  { admission_number: 1, downloaded_at: -1 },
  { name: 'ht_photos_by_admission', partialFilterExpression: hallTicketPhotos }
);
downloadLogSchema.index(
  { student_name: 1, downloaded_at: -1 },
  { name: 'ht_photos_by_name', partialFilterExpression: hallTicketPhotos }
);

const DownloadLog = mongoose.model('DownloadLog', downloadLogSchema);

module.exports = DownloadLog;
