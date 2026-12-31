import mongoose from 'mongoose';

const solutionArticleSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    category: { type: String, required: true, index: true },
    platform: { type: String, default: 'All Platforms', index: true },
    summary: { type: String, required: true },
    whyItHappens: [{ type: String }],
    steps: [
      {
        title: { type: String, required: true },
        detail: { type: String, required: true },
      },
    ],
    officialLinks: [
      {
        label: { type: String, required: true },
        url: { type: String, required: true },
      },
    ],
    whenToFile: { type: String, required: true },
    estimatedTime: { type: String, default: '10–15 min' },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const SolutionArticle = mongoose.model('SolutionArticle', solutionArticleSchema);
