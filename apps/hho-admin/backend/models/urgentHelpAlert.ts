import mongoose, { Schema, Document } from 'mongoose';

interface IUrgentHelpAlert extends Document {
  title: string;
  description: string;
  subtitle: string;
  contactMethods: Array<{
    method: string;
    description: string;
    value: string;
    icon: string;
    color: string;
  }>;
  buttons: Array<{
    text: string;
    icon: string;
    style: string;
  }>;
}

const urgentHelpAlertSchema: Schema = new Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  subtitle: { type: String, required: true },
  contactMethods: [{
    method: String,
    description: String,
    value: String,
    icon: String,
    color: String,
  }],
  buttons: [{
    text: String,
    icon: String,
    style: String,
  }],
});

export default mongoose.model<IUrgentHelpAlert>('UrgentHelpAlert', urgentHelpAlertSchema);