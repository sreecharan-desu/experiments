import mongoose, { Schema, Document } from 'mongoose';

interface IHelpOption extends Document {
  icon: string;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  impact: string;
  cta: string;
}

const helpOptionSchema: Schema = new Schema({
  icon: { type: String, required: true },
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  description: { type: String, required: true },
  color: { type: String, required: true },
  impact: { type: String, required: true },
  cta: { type: String, required: true },
});

export default mongoose.model<IHelpOption>('HelpOption', helpOptionSchema);