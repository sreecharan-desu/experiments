import { Schema, model } from 'mongoose';

const imageSchema = new Schema({
  title: { type: String, required: true },
  url: { type: String, required: true },
  downloadUrl: { type: String, required: true },
  width: { type: Number, default: 400 },
  height: { type: Number, default: 300 },
  cloudinaryPublicId: { type: String, required: true },
});

export default model('Image', imageSchema);