import mongoose, { Schema, Document } from 'mongoose';

interface IAbout extends Document {
  title: string;
  highlightedTitle: string;
  description: string;
  stats: Array<{ value: string; label: string }>;
  sectionLabel: string;
}

const aboutSchema: Schema = new Schema({
  title: { type: String, required: true },
  highlightedTitle: { type: String, required: true },
  description: { type: String, required: true },
  stats: [{
    value: String,
    label: String,
  }],
  sectionLabel: { type: String, required: true },
});

export default mongoose.model<IAbout>('About', aboutSchema);