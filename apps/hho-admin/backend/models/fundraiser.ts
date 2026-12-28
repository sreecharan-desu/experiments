import mongoose, { Schema, Document } from 'mongoose';

interface IFundraiser extends Document {
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  stats?: Array<{ icon: string; title: string; value: string; color: string }>;
  ctaSection?: {
    title: string;
    description: string;
    buttons: Array<{ text: string; style: string }>;
  };
  buttons?: Array<{ text: string; icon: string }>;
}

const fundraiserSchema: Schema = new Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  targetAmount: { type: Number, required: true },
  currentAmount: { type: Number, default: 0 },
  stats: [{
    icon: String,
    title: String,
    value: String,
    color: String,
  }],
  ctaSection: {
    title: String,
    description: String,
    buttons: [{
      text: String,
      style: String,
    }],
  },
  buttons: [{
    text: String,
    icon: String,
  }],
});

export default mongoose.model<IFundraiser>('Fundraiser', fundraiserSchema);