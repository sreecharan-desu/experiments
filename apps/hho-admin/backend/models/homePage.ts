import mongoose, { Schema, Document } from 'mongoose';

interface IHomePage extends Document {
  header: {
    logoAlt: string;
    brand: string;
    navItems: Array<{ name: string; ref: string }>;
    buttons: Array<{ text: string; style: string }>;
  };
  helpPopup: {
    title: string;
    icon: string;
    details: Array<{
      icon: string;
      label: string;
      content: string[];
      link?: string;
    }>;
  };
  donatePopup: {
    motivationalMessages: string[];
    paymentMethods: Array<{
      label: string;
      content: string[];
      qr?: string;
    }>;
    donationStats: {
      totalDonations: number;
      goal: number;
    };
    donationMessageTemplate: string;
    impactMessages: Record<string, string>;
  };
  confirmationModal: {
    title: string;
    message: string;
    button: string;
  };
}

const homePageSchema: Schema = new Schema({
  header: {
    logoAlt: String,
    brand: String,
    navItems: [{
      name: String,
      ref: String,
    }],
    buttons: [{
      text: String,
      style: String,
    }],
  },
  helpPopup: {
    title: String,
    icon: String,
    details: [{
      icon: String,
      label: String,
      content: [String],
      link: String,
    }],
  },
  donatePopup: {
    motivationalMessages: [String],
    paymentMethods: [{
      label: String,
      content: [String],
      qr: String,
    }],
    donationStats: {
      totalDonations: Number,
      goal: Number,
    },
    donationMessageTemplate: String,
    impactMessages: Object,
  },
  confirmationModal: {
    title: String,
    message: String,
    button: String,
  },
});

export default mongoose.model<IHomePage>('HomePage', homePageSchema);