/**
 * SynthoraAI Candidate Crawlers - Main Entry Point
 *
 * This is the orchestrator that coordinates all crawler types
 * and manages the overall crawling workflow.
 */

import dotenv from 'dotenv';
import GovernmentCrawler from './crawlers/governmentCrawler.js';
import NewsCrawler from './crawlers/newsCrawler.js';
import RSSCrawler from './crawlers/rssCrawler.js';
import DynamicCrawler from './crawlers/dynamicCrawler.js';
import APICrawler from './crawlers/apiCrawler.js';
import SemanticCrawler from './crawlers/semanticCrawler.js';
import { logger } from './utils/logger.js';
import { connectDatabase, disconnectDatabase } from './utils/database.js';
import { sendToBackend } from './utils/backendClient.js';

dotenv.config();

/**
 * Main orchestrator class for all crawlers
 */
class CrawlerOrchestrator {
  constructor() {
    this.crawlers = {
      government: new GovernmentCrawler(),
      news: new NewsCrawler(),
      rss: new RSSCrawler(),
      dynamic: new DynamicCrawler(),
      api: new APICrawler(),
      semantic: new SemanticCrawler()
    };

    this.stats = {
      totalArticles: 0,
      successfulCrawls: 0,
      failedCrawls: 0,
      startTime: null,
      endTime: null
    };
  }

  /**
   * Run all crawlers in parallel
   */
  async runAll() {
    try {
      logger.info('🚀 Starting SynthoraAI crawler orchestration');
      this.stats.startTime = new Date();

      // Connect to database
      await connectDatabase();

      // Run all crawlers in parallel
      const results = await Promise.allSettled([
        this.crawlers.government.crawl(),
        this.crawlers.news.crawl(),
        this.crawlers.rss.crawl(),
        this.crawlers.api.crawl(),
        this.crawlers.semantic.crawl()
      ]);

      // Process results
      const allArticles = [];
      results.forEach((result, index) => {
        const crawlerName = Object.keys(this.crawlers)[index];

        if (result.status === 'fulfilled') {
          logger.info(`✅ ${crawlerName} crawler completed: ${result.value.length} articles`);
          allArticles.push(...result.value);
          this.stats.successfulCrawls++;
        } else {
          logger.error(`❌ ${crawlerName} crawler failed:`, result.reason);
          this.stats.failedCrawls++;
        }
      });

      // Remove duplicates
      const uniqueArticles = this.deduplicateArticles(allArticles);
      this.stats.totalArticles = uniqueArticles.length;

      // Send to backend
      await this.saveArticles(uniqueArticles);

      this.stats.endTime = new Date();
      this.printStats();

      // Cleanup
      await disconnectDatabase();

      return uniqueArticles;
    } catch (error) {
      logger.error('❌ Orchestrator error:', error);
      throw error;
    }
  }

  /**
   * Run a specific crawler by name
   */
  async runCrawler(name) {
    const crawler = this.crawlers[name];
    if (!crawler) {
      throw new Error(`Crawler "${name}" not found`);
    }

    logger.info(`🚀 Running ${name} crawler`);

    await connectDatabase();
    const articles = await crawler.crawl();
    await this.saveArticles(articles);
    await disconnectDatabase();

    logger.info(`✅ ${name} crawler completed: ${articles.length} articles`);
    return articles;
  }

  /**
   * Remove duplicate articles based on URL and content hash
   */
  deduplicateArticles(articles) {
    const seen = new Set();
    return articles.filter(article => {
      const key = `${article.url}|${article.contentHash || ''}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Save articles to database and backend
   */
  async saveArticles(articles) {
    logger.info(`💾 Saving ${articles.length} articles...`);

    try {
      // Send to backend API
      const response = await sendToBackend(articles);
      logger.info(`✅ Saved ${response.saved} articles to backend`);
      return response;
    } catch (error) {
      logger.error('❌ Failed to save articles:', error);
      throw error;
    }
  }

  /**
   * Print crawling statistics
   */
  printStats() {
    const duration = (this.stats.endTime - this.stats.startTime) / 1000;

    logger.info('\n' + '='.repeat(60));
    logger.info('📊 CRAWLING STATISTICS');
    logger.info('='.repeat(60));
    logger.info(`Total Articles:      ${this.stats.totalArticles}`);
    logger.info(`Successful Crawlers: ${this.stats.successfulCrawls}`);
    logger.info(`Failed Crawlers:     ${this.stats.failedCrawls}`);
    logger.info(`Duration:            ${duration.toFixed(2)}s`);
    logger.info(`Rate:                ${(this.stats.totalArticles / duration).toFixed(2)} articles/sec`);
    logger.info('='.repeat(60) + '\n');
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    const orchestrator = new CrawlerOrchestrator();

    // Check command line arguments
    const args = process.argv.slice(2);
    const command = args[0];

    if (command && orchestrator.crawlers[command]) {
      // Run specific crawler
      await orchestrator.runCrawler(command);
    } else {
      // Run all crawlers
      await orchestrator.runAll();
    }

    process.exit(0);
  } catch (error) {
    logger.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { CrawlerOrchestrator };
export default main;
