import mongoose, { Schema, Document } from 'mongoose';

interface IWhy extends Document {
  title: string;
  highlightedTitle: string;
  description: string;
  sectionLabel: string;
  pillars: Array<{
    icon: string;
    title: string;
    description: string;
    color: string;
    stats: string;
  }>;
}

const whySchema: Schema = new Schema({
  title: { type: String, required: true },
  highlightedTitle: { type: String, required: true },
  description: { type: String, required: true },
  sectionLabel: { type: String, required: true },
  pillars: [{
    icon: String,
    title: String,
    description: String,
    color: String,
    stats: String,
  }],
});

export default mongoose.model<IWhy>('Why', whySchema);