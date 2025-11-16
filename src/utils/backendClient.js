/**
 * Backend API Client - Sends articles to SynthoraAI backend
 */

import axios from 'axios';
import { logger } from './logger.js';

const BACKEND_URL = process.env.AICC_API_URL || 'https://ai-content-curator-backend.vercel.app';
const API_KEY = process.env.BACKEND_API_KEY || '';

/**
 * Send articles to backend
 */
async function sendToBackend(articles) {
  try {
    logger.info(`📤 Sending ${articles.length} articles to backend...`);

    const response = await axios.post(
      `${BACKEND_URL}/api/articles/bulk`,
      { articles },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_KEY ? `Bearer ${API_KEY}` : '',
          'User-Agent': 'SynthoraAI-Crawler/1.0'
        },
        timeout: 60000
      }
    );

    logger.info(`✅ Successfully sent articles to backend: ${response.data.saved} saved`);
    return response.data;
  } catch (error) {
    logger.error('❌ Failed to send articles to backend:', error.message);

    // Fallback: try sending individually
    if (articles.length > 1) {
      return await sendIndividually(articles);
    }

    throw error;
  }
}

/**
 * Send articles individually (fallback)
 */
async function sendIndividually(articles) {
  logger.info('Trying to send articles individually...');

  const results = {
    saved: 0,
    skipped: 0,
    errors: 0
  };

  for (const article of articles) {
    try {
      await axios.post(
        `${BACKEND_URL}/api/articles`,
        article,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': API_KEY ? `Bearer ${API_KEY}` : ''
          },
          timeout: 30000
        }
      );
      results.saved++;
    } catch (error) {
      if (error.response?.status === 409) {
        results.skipped++;
      } else {
        logger.error(`Error sending article ${article.url}:`, error.message);
        results.errors++;
      }
    }

    // Rate limiting
    await sleep(100);
  }

  logger.info(`Individual send complete: ${results.saved} saved, ${results.skipped} skipped, ${results.errors} errors`);
  return results;
}

/**
 * Fetch articles from backend
 */
async function fetchFromBackend(options = {}) {
  try {
    const params = new URLSearchParams({
      page: options.page || 1,
      limit: options.limit || 50,
      ...(options.source && { source: options.source }),
      ...(options.sourceType && { sourceType: options.sourceType })
    });

    const response = await axios.get(
      `${BACKEND_URL}/api/articles?${params}`,
      {
        headers: {
          'Authorization': API_KEY ? `Bearer ${API_KEY}` : ''
        },
        timeout: 30000
      }
    );

    return response.data;
  } catch (error) {
    logger.error('Failed to fetch from backend:', error.message);
    throw error;
  }
}

/**
 * Delete old articles from backend
 */
async function deleteOldArticles(days = 30) {
  try {
    const response = await axios.delete(
      `${BACKEND_URL}/api/articles/cleanup`,
      {
        params: { days },
        headers: {
          'Authorization': API_KEY ? `Bearer ${API_KEY}` : ''
        },
        timeout: 30000
      }
    );

    logger.info(`Deleted ${response.data.deleted} old articles from backend`);
    return response.data;
  } catch (error) {
    logger.error('Failed to delete old articles:', error.message);
    throw error;
  }
}

/**
 * Health check
 */
async function healthCheck() {
  try {
    const response = await axios.get(
      `${BACKEND_URL}/api/health`,
      { timeout: 10000 }
    );
    return response.data;
  } catch (error) {
    logger.error('Backend health check failed:', error.message);
    return { status: 'error', message: error.message };
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export {
  sendToBackend,
  fetchFromBackend,
  deleteOldArticles,
  healthCheck
};
