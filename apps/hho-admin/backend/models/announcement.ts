import mongoose, { Schema, Document } from 'mongoose';

interface IAnnouncement extends Document {
  title: string;
  message: string;
  time: string;
  location: string;
  priority: string;
}

const announcementSchema: Schema = new Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  time: { type: String },
  location: { type: String },
  priority: { type: String, default: 'medium' },
});

export default mongoose.model<IAnnouncement>('Announcement', announcementSchema);