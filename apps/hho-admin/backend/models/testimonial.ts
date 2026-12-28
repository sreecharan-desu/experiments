import mongoose, { Schema, Document } from 'mongoose';

interface ITestimonial extends Document {
  name: string;
  avatar?: string;
  handle?: string;
  avatarBg?: string;
  content: string;
  role?: string;
}

const testimonialSchema: Schema = new Schema({
  name: { type: String, required: true },
  avatar: { type: String },
  handle: { type: String },
  avatarBg: { type: String },
  content: { type: String, required: true },
  role: { type: String },
});

export default mongoose.model<ITestimonial>('Testimonial', testimonialSchema);