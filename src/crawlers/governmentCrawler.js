/**
 * Government Crawler - Crawls official government websites
 * Supports: White House, State.gov, Congress.gov, Federal Register, etc.
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import { logger } from '../utils/logger.js';
import { generateSummary } from '../utils/aiSummary.js';
import { BaseCrawler } from './baseCrawler.js';
import pLimit from 'p-limit';

class GovernmentCrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    this.sources = options.sources || this.getDefaultSources();
  }

  /**
   * Get default government sources
   */
  getDefaultSources() {
    return [
      {
        name: 'White House',
        url: 'https://www.whitehouse.gov/briefing-room/',
        selectors: {
          articles: '.briefing-statement',
          title: 'h3.briefing-statement__title a',
          link: 'h3.briefing-statement__title a',
          date: 'time',
          content: '.body-content'
        }
      },
      {
        name: 'Department of State',
        url: 'https://www.state.gov/press-releases/',
        selectors: {
          articles: '.collection-result',
          title: '.collection-result__title a',
          link: '.collection-result__title a',
          date: '.collection-result__date',
          content: '.entry-content'
        }
      },
      {
        name: 'Congress.gov',
        url: 'https://www.congress.gov/search?q={%22source%22:%22legislation%22}',
        selectors: {
          articles: '.expanded',
          title: 'span.result-heading a',
          link: 'span.result-heading a',
          date: '.result-item span.date',
          content: '.bill-summary'
        }
      },
      {
        name: 'Federal Register',
        url: 'https://www.federalregister.gov/documents/search',
        selectors: {
          articles: '.document-wrapper',
          title: 'h3.title a',
          link: 'h3.title a',
          date: 'p.doc-type time',
          content: '.abstract'
        }
      },
      {
        name: 'USA.gov News',
        url: 'https://www.usa.gov/about-the-us',
        selectors: {
          articles: 'article',
          title: 'h2 a, h3 a',
          link: 'h2 a, h3 a',
          date: 'time',
          content: '.content'
        }
      }
    ];
  }

  /**
   * Crawl all government sources
   */
  async crawl() {
    logger.info(`🏛️  Starting government crawler for ${this.sources.length} sources`);

    const limit = pLimit(this.options.maxConcurrent || 3);
    const promises = this.sources.map(source =>
      limit(() => this.crawlSource(source))
    );

    const results = await Promise.allSettled(promises);
    const articles = results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value);

    logger.info(`✅ Government crawler completed: ${articles.length} articles`);
    return articles;
  }

  /**
   * Crawl a specific government source
   */
  async crawlSource(source) {
    try {
      logger.info(`Crawling ${source.name}...`);

      // Fetch listing page
      const response = await this.fetchWithRetry(source.url);
      const $ = cheerio.load(response.data);

      // Extract article links
      const articleLinks = [];
      $(source.selectors.articles).each((i, elem) => {
        const title = $(elem).find(source.selectors.title).text().trim();
        let link = $(elem).find(source.selectors.link).attr('href');
        const date = $(elem).find(source.selectors.date).text().trim();

        // Make absolute URL
        if (link && !link.startsWith('http')) {
          const baseUrl = new URL(source.url).origin;
          link = new URL(link, baseUrl).href;
        }

        if (title && link) {
          articleLinks.push({ title, url: link, date, source: source.name });
        }
      });

      logger.info(`Found ${articleLinks.length} articles from ${source.name}`);

      // Fetch full article content
      const limit = pLimit(this.options.maxConcurrent || 3);
      const articles = await Promise.all(
        articleLinks.slice(0, this.options.maxArticlesPerSource || 20).map(link =>
          limit(() => this.fetchArticleContent(link, source))
        )
      );

      return articles.filter(a => a !== null);
    } catch (error) {
      logger.error(`Error crawling ${source.name}:`, error.message);
      return [];
    }
  }

  /**
   * Fetch full article content
   */
  async fetchArticleContent(articleMeta, source) {
    try {
      const response = await this.fetchWithRetry(articleMeta.url);
      const $ = cheerio.load(response.data);

      // Extract content
      const contentSelector = source.selectors.content || 'article, .content, .entry-content';
      const content = $(contentSelector).text().trim();

      if (!content || content.length < this.options.minArticleLength || 100) {
        logger.warn(`Skipping article (too short): ${articleMeta.title}`);
        return null;
      }

      // Generate AI summary
      let summary = '';
      try {
        summary = await generateSummary(content);
      } catch (error) {
        logger.warn(`Failed to generate summary for ${articleMeta.title}:`, error.message);
        summary = content.substring(0, 200) + '...';
      }

      // Extract metadata
      const article = {
        title: articleMeta.title,
        url: articleMeta.url,
        content: content,
        summary: summary,
        source: articleMeta.source,
        sourceType: 'government',
        publishedAt: this.parseDate(articleMeta.date),
        fetchedAt: new Date(),
        topics: this.extractTopics(content),
        author: this.extractAuthor($),
        language: 'en',
        contentHash: this.generateHash(content)
      };

      logger.info(`✅ Fetched: ${article.title.substring(0, 50)}...`);
      return article;
    } catch (error) {
      logger.error(`Error fetching article ${articleMeta.url}:`, error.message);
      return null;
    }
  }

  /**
   * Extract author from page
   */
  extractAuthor($) {
    const authorSelectors = [
      'meta[name="author"]',
      '.author',
      '.byline',
      '[rel="author"]'
    ];

    for (const selector of authorSelectors) {
      const author = $(selector).attr('content') || $(selector).text().trim();
      if (author) return author;
    }

    return 'Government Official';
  }
}

export default GovernmentCrawler;
