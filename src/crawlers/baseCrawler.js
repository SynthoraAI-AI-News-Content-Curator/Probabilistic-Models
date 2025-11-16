/**
 * Base Crawler - Abstract base class for all crawlers
 * Provides common functionality like retry logic, rate limiting, etc.
 */

import axios from 'axios';
import pRetry from 'p-retry';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';
import robotsParser from 'robots-parser';

class BaseCrawler {
  constructor(options = {}) {
    this.options = {
      maxConcurrent: options.maxConcurrent || parseInt(process.env.MAX_CONCURRENT_REQUESTS) || 5,
      timeout: options.timeout || parseInt(process.env.REQUEST_TIMEOUT) || 30000,
      retryAttempts: options.retryAttempts || parseInt(process.env.RETRY_ATTEMPTS) || 3,
      rateLimit: options.rateLimit || parseInt(process.env.RATE_LIMIT_DELAY) || 1000,
      minArticleLength: options.minArticleLength || parseInt(process.env.MIN_ARTICLE_LENGTH) || 100,
      maxArticleLength: options.maxArticleLength || parseInt(process.env.MAX_ARTICLE_LENGTH) || 50000,
      maxArticlesPerSource: options.maxArticlesPerSource || parseInt(process.env.MAX_ARTICLES_PER_SOURCE) || 50,
      userAgent: options.userAgent || process.env.PUPPETEER_USER_AGENT || 'Mozilla/5.0 (compatible; SynthoraAI-Bot/1.0; +https://synthoraai.vercel.app)',
      ...options
    };

    this.robotsCache = new Map();
  }

  /**
   * Fetch URL with retry logic
   */
  async fetchWithRetry(url, options = {}) {
    return pRetry(
      async () => {
        // Check robots.txt
        const allowed = await this.checkRobotsTxt(url);
        if (!allowed) {
          throw new Error(`Blocked by robots.txt: ${url}`);
        }

        // Rate limiting
        await this.sleep(this.options.rateLimit);

        // Fetch
        const response = await axios.get(url, {
          timeout: this.options.timeout,
          headers: {
            'User-Agent': this.options.userAgent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            ...options.headers
          },
          ...options
        });

        return response;
      },
      {
        retries: this.options.retryAttempts,
        onFailedAttempt: error => {
          logger.warn(`Attempt ${error.attemptNumber} failed for ${url}. ${error.retriesLeft} retries left.`);
        }
      }
    );
  }

  /**
   * Check robots.txt before crawling
   */
  async checkRobotsTxt(url) {
    try {
      const urlObj = new URL(url);
      const robotsUrl = `${urlObj.protocol}//${urlObj.host}/robots.txt`;

      // Check cache
      if (!this.robotsCache.has(robotsUrl)) {
        try {
          const response = await axios.get(robotsUrl, { timeout: 5000 });
          const robots = robotsParser(robotsUrl, response.data);
          this.robotsCache.set(robotsUrl, robots);
        } catch (error) {
          // If robots.txt doesn't exist, allow crawling
          this.robotsCache.set(robotsUrl, { isAllowed: () => true });
        }
      }

      const robots = this.robotsCache.get(robotsUrl);
      return robots.isAllowed(url, this.options.userAgent);
    } catch (error) {
      // If robots.txt check fails, allow crawling
      return true;
    }
  }

  /**
   * Generate content hash for deduplication
   */
  generateHash(content) {
    return crypto.createHash('md5').update(content).digest('hex');
  }

  /**
   * Parse date string to Date object
   */
  parseDate(dateString) {
    if (!dateString) return new Date();

    const date = new Date(dateString);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  /**
   * Extract topics from content using simple keyword matching
   */
  extractTopics(content) {
    const topicKeywords = {
      'politics': ['government', 'congress', 'senate', 'president', 'legislation', 'policy'],
      'economy': ['economy', 'market', 'finance', 'budget', 'trade', 'employment'],
      'health': ['health', 'healthcare', 'medical', 'disease', 'pandemic', 'vaccine'],
      'education': ['education', 'school', 'university', 'student', 'teacher'],
      'technology': ['technology', 'tech', 'digital', 'cyber', 'ai', 'software'],
      'environment': ['environment', 'climate', 'energy', 'pollution', 'sustainability'],
      'defense': ['defense', 'military', 'security', 'armed forces', 'veteran'],
      'foreign-policy': ['foreign', 'international', 'diplomacy', 'treaty', 'embassy'],
      'justice': ['justice', 'law', 'court', 'legal', 'attorney'],
      'infrastructure': ['infrastructure', 'transportation', 'construction', 'bridge', 'road']
    };

    const topics = [];
    const lowerContent = content.toLowerCase();

    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(keyword => lowerContent.includes(keyword))) {
        topics.push(topic);
      }
    }

    return topics.length > 0 ? topics : ['general'];
  }

  /**
   * Sleep for specified milliseconds
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Sanitize text (remove extra whitespace, special characters)
   */
  sanitizeText(text) {
    return text
      .replace(/\s+/g, ' ')
      .replace(/[\r\n]+/g, ' ')
      .trim();
  }

  /**
   * Validate article data
   */
  validateArticle(article) {
    if (!article.title || !article.url || !article.content) {
      return false;
    }

    if (article.content.length < this.options.minArticleLength) {
      return false;
    }

    if (article.content.length > this.options.maxArticleLength) {
      return false;
    }

    return true;
  }

  /**
   * Abstract method - must be implemented by subclasses
   */
  async crawl() {
    throw new Error('crawl() method must be implemented by subclass');
  }
}

export { BaseCrawler };
export default BaseCrawler;
