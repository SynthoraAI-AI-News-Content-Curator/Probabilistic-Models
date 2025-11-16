/**
 * Dynamic Content Crawler - Handles JavaScript-rendered content
 * Uses Puppeteer for sites that require browser rendering
 */

import puppeteer from 'puppeteer';
import { logger } from '../utils/logger.js';
import { generateSummary } from '../utils/aiSummary.js';
import { BaseCrawler } from './baseCrawler.js';

class DynamicCrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    this.browser = null;
    this.headless = options.headless !== false;
  }

  /**
   * Initialize browser
   */
  async init() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: this.headless ? 'new' : false,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu'
        ]
      });
      logger.info('🌐 Puppeteer browser launched');
    }
  }

  /**
   * Close browser
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      logger.info('🌐 Puppeteer browser closed');
    }
  }

  /**
   * Crawl dynamic content sites
   */
  async crawl() {
    logger.info('🌐 Starting dynamic content crawler');

    try {
      await this.init();

      const sources = this.getDynamicSources();
      const articles = [];

      for (const source of sources) {
        try {
          const sourceArticles = await this.crawlDynamic(source);
          articles.push(...sourceArticles);
        } catch (error) {
          logger.error(`Error crawling ${source.url}:`, error.message);
        }
      }

      logger.info(`✅ Dynamic crawler completed: ${articles.length} articles`);
      return articles;
    } finally {
      await this.close();
    }
  }

  /**
   * Get sources that require dynamic rendering
   */
  getDynamicSources() {
    return [
      {
        url: 'https://www.congress.gov/search?q=%7B%22source%22%3A%22legislation%22%7D',
        name: 'Congress.gov',
        waitFor: '.expanded',
        articleSelector: '.expanded',
        linkSelector: 'span.result-heading a'
      },
      {
        url: 'https://www.politico.com/',
        name: 'Politico',
        waitFor: 'article',
        articleSelector: 'article',
        linkSelector: 'h3 a'
      }
    ];
  }

  /**
   * Crawl a dynamic website
   */
  async crawlDynamic(source) {
    const page = await this.browser.newPage();

    try {
      // Set user agent
      await page.setUserAgent(this.options.userAgent);

      // Set viewport
      await page.setViewport({ width: 1920, height: 1080 });

      // Navigate to page
      logger.info(`Navigating to ${source.url}`);
      await page.goto(source.url, {
        waitUntil: 'networkidle2',
        timeout: this.options.timeout
      });

      // Wait for content to load
      await page.waitForSelector(source.waitFor, { timeout: 10000 });

      // Handle infinite scroll if needed
      if (source.infiniteScroll) {
        await this.handleInfiniteScroll(page);
      }

      // Extract article links
      const articleLinks = await page.evaluate((selector, linkSelector) => {
        const articles = [];
        const elements = document.querySelectorAll(selector);

        elements.forEach(elem => {
          const linkElem = elem.querySelector(linkSelector);
          if (linkElem) {
            articles.push({
              title: linkElem.textContent.trim(),
              url: linkElem.href
            });
          }
        });

        return articles;
      }, source.articleSelector, source.linkSelector);

      logger.info(`Found ${articleLinks.length} articles from ${source.name}`);

      // Fetch article content
      const articles = [];
      for (const link of articleLinks.slice(0, 10)) {
        try {
          const article = await this.fetchDynamicArticle(link, source.name);
          if (article) {
            articles.push(article);
          }
        } catch (error) {
          logger.error(`Error fetching ${link.url}:`, error.message);
        }
      }

      return articles;
    } finally {
      await page.close();
    }
  }

  /**
   * Fetch a single article with dynamic content
   */
  async fetchDynamicArticle(articleMeta, sourceName) {
    const page = await this.browser.newPage();

    try {
      await page.setUserAgent(this.options.userAgent);
      await page.goto(articleMeta.url, {
        waitUntil: 'networkidle2',
        timeout: this.options.timeout
      });

      // Extract content
      const content = await page.evaluate(() => {
        // Try common selectors
        const selectors = [
          'article',
          '.article-content',
          '.entry-content',
          '.content',
          'main'
        ];

        for (const selector of selectors) {
          const elem = document.querySelector(selector);
          if (elem) {
            return elem.innerText;
          }
        }

        return document.body.innerText;
      });

      if (!content || content.length < this.options.minArticleLength) {
        return null;
      }

      // Generate summary
      const summary = await generateSummary(content);

      return {
        title: articleMeta.title,
        url: articleMeta.url,
        content: content,
        summary: summary,
        source: sourceName,
        sourceType: 'news',
        publishedAt: new Date(),
        fetchedAt: new Date(),
        topics: this.extractTopics(content),
        author: 'Unknown',
        language: 'en',
        contentHash: this.generateHash(content)
      };
    } finally {
      await page.close();
    }
  }

  /**
   * Handle infinite scroll pages
   */
  async handleInfiniteScroll(page, maxScrolls = 5) {
    for (let i = 0; i < maxScrolls; i++) {
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      await this.sleep(2000);
    }
  }

  /**
   * Take screenshot (useful for debugging)
   */
  async screenshot(url, path) {
    await this.init();
    const page = await this.browser.newPage();

    try {
      await page.goto(url, { waitUntil: 'networkidle2' });
      await page.screenshot({ path, fullPage: true });
      logger.info(`Screenshot saved: ${path}`);
    } finally {
      await page.close();
    }
  }
}

export default DynamicCrawler;
