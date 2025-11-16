/**
 * MongoDB Database Connection and Models
 */

import mongoose from 'mongoose';
import { logger } from './logger.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/synthoraai';

/**
 * Article Schema
 */
const articleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    index: true
  },
  url: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  content: {
    type: String,
    required: true
  },
  summary: {
    type: String,
    default: ''
  },
  source: {
    type: String,
    required: true,
    index: true
  },
  sourceType: {
    type: String,
    enum: ['government', 'news', 'other'],
    default: 'news',
    index: true
  },
  publishedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  fetchedAt: {
    type: Date,
    default: Date.now
  },
  topics: [{
    type: String,
    index: true
  }],
  author: {
    type: String,
    default: 'Unknown'
  },
  imageUrl: {
    type: String
  },
  language: {
    type: String,
    default: 'en'
  },
  contentHash: {
    type: String,
    unique: true,
    index: true
  },
  relevanceScore: {
    type: Number,
    default: 0
  },
  entities: {
    people: [String],
    places: [String],
    organizations: [String],
    dates: [String]
  },
  keywords: [String],
  sentiment: {
    score: Number,
    label: String
  }
}, {
  timestamps: true
});

// Indexes
articleSchema.index({ title: 'text', content: 'text' });
articleSchema.index({ publishedAt: -1 });
articleSchema.index({ source: 1, publishedAt: -1 });

const Article = mongoose.model('Article', articleSchema);

/**
 * Connect to MongoDB
 */
async function connectDatabase() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    logger.info('✅ Connected to MongoDB');
  } catch (error) {
    logger.error('❌ MongoDB connection error:', error);
    throw error;
  }
}

/**
 * Disconnect from MongoDB
 */
async function disconnectDatabase() {
  try {
    await mongoose.disconnect();
    logger.info('✅ Disconnected from MongoDB');
  } catch (error) {
    logger.error('❌ MongoDB disconnection error:', error);
    throw error;
  }
}

/**
 * Save articles to database
 */
async function saveArticles(articles) {
  const results = {
    saved: 0,
    skipped: 0,
    errors: 0
  };

  for (const article of articles) {
    try {
      await Article.findOneAndUpdate(
        { url: article.url },
        article,
        { upsert: true, new: true }
      );
      results.saved++;
    } catch (error) {
      if (error.code === 11000) {
        // Duplicate key error
        results.skipped++;
      } else {
        logger.error(`Error saving article ${article.url}:`, error.message);
        results.errors++;
      }
    }
  }

  return results;
}

/**
 * Get articles from database
 */
async function getArticles(filter = {}, options = {}) {
  try {
    const articles = await Article.find(filter)
      .sort(options.sort || { publishedAt: -1 })
      .limit(options.limit || 100)
      .skip(options.skip || 0);

    return articles;
  } catch (error) {
    logger.error('Error fetching articles:', error);
    throw error;
  }
}

/**
 * Delete old articles
 */
async function deleteOldArticles(days = 30) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const result = await Article.deleteMany({
      publishedAt: { $lt: cutoffDate }
    });

    logger.info(`Deleted ${result.deletedCount} old articles`);
    return result.deletedCount;
  } catch (error) {
    logger.error('Error deleting old articles:', error);
    throw error;
  }
}

export {
  connectDatabase,
  disconnectDatabase,
  saveArticles,
  getArticles,
  deleteOldArticles,
  Article
};
