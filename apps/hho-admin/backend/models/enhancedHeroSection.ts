import { Schema, model } from 'mongoose';

const enhancedHeroSectionSchema = new Schema({
  heroMessages: [{
    title: { type: String, required: true },
    highlightedWords: [String],
    subtitle: String,
    cta: String,
  }],
  features: [{
    icon: String,
    text: String,
    color: String,
  }],
  accessibility: {
    skipLink: String,
    logoAlt: String,
  },
});

export default model('EnhancedHeroSection', enhancedHeroSectionSchema);