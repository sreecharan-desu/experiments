import mongoose, { Schema, Document } from 'mongoose';

interface ICampaign extends Document {
  name: string;
  date: string;
  description: string;
  impact: string;
  status: string;
}

const campaignSchema: Schema = new Schema({
  name: { type: String, required: true },
  date: { type: String },
  description: { type: String, required: true },
  impact: { type: String },
  status: { type: String, default: 'active' },
});

export default mongoose.model<ICampaign>('Campaign', campaignSchema);