/**
 * News Crawler - Aggregates news from major outlets
 * Supports: NewsAPI, BBC, NYT, Reuters, AP, Guardian, etc.
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import { logger } from '../utils/logger.js';
import { generateSummary } from '../utils/aiSummary.js';
import { BaseCrawler } from './baseCrawler.js';
import pLimit from 'p-limit';

class NewsCrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    this.apiKey = process.env.NEWS_API_KEY;
    this.sources = options.sources || this.getDefaultSources();
  }

  /**
   * Get default news sources
   */
  getDefaultSources() {
    return [
      {
        name: 'BBC News',
        url: 'https://www.bbc.com/news',
        newsApiId: 'bbc-news',
        selectors: {
          articles: 'article',
          title: 'h3',
          link: 'a',
          content: 'article'
        }
      },
      {
        name: 'Reuters',
        url: 'https://www.reuters.com/world/',
        newsApiId: 'reuters',
        selectors: {
          articles: '[data-testid="MediaStoryCard"]',
          title: '[data-testid="Heading"]',
          link: 'a',
          content: 'article'
        }
      },
      {
        name: 'Associated Press',
        url: 'https://apnews.com/',
        newsApiId: 'associated-press',
        selectors: {
          articles: '.CardHeadline',
          title: 'h3',
          link: 'a',
          content: '.Article'
        }
      },
      {
        name: 'The Guardian',
        url: 'https://www.theguardian.com/us',
        newsApiId: 'the-guardian',
        selectors: {
          articles: '.fc-item',
          title: '.fc-item__title',
          link: '.fc-item__link',
          content: '.content__article-body'
        }
      }
    ];
  }

  /**
   * Crawl all news sources
   */
  async crawl() {
    logger.info(`📰 Starting news crawler for ${this.sources.length} sources`);

    const articles = [];

    // Try NewsAPI first (faster and more reliable)
    if (this.apiKey) {
      try {
        const newsApiArticles = await this.fetchFromNewsAPI();
        articles.push(...newsApiArticles);
      } catch (error) {
        logger.error('NewsAPI fetch failed:', error.message);
      }
    }

    // Fallback to web scraping
    const limit = pLimit(this.options.maxConcurrent || 3);
    const promises = this.sources.map(source =>
      limit(() => this.crawlSource(source))
    );

    const results = await Promise.allSettled(promises);
    const scrapedArticles = results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value);

    articles.push(...scrapedArticles);

    logger.info(`✅ News crawler completed: ${articles.length} articles`);
    return articles;
  }

  /**
   * Fetch articles from NewsAPI
   */
  async fetchFromNewsAPI() {
    try {
      logger.info('Fetching from NewsAPI...');

      const response = await axios.get('https://newsapi.org/v2/top-headlines', {
        params: {
          apiKey: this.apiKey,
          country: 'us',
          category: 'general',
          pageSize: 50
        }
      });

      const articles = await Promise.all(
        response.data.articles.map(async article => {
          let summary = article.description;

          // Generate better summary if content available
          if (article.content) {
            try {
              summary = await generateSummary(article.content);
            } catch (error) {
              logger.warn(`Summary generation failed for ${article.title}`);
            }
          }

          return {
            title: article.title,
            url: article.url,
            content: article.content || article.description,
            summary: summary,
            source: article.source.name,
            sourceType: 'news',
            publishedAt: new Date(article.publishedAt),
            fetchedAt: new Date(),
            topics: [],
            author: article.author || 'Unknown',
            imageUrl: article.urlToImage,
            language: 'en',
            contentHash: this.generateHash(article.content || article.description)
          };
        })
      );

      logger.info(`✅ Fetched ${articles.length} articles from NewsAPI`);
      return articles;
    } catch (error) {
      logger.error('NewsAPI error:', error.message);
      return [];
    }
  }

  /**
   * Crawl a specific news source via web scraping
   */
  async crawlSource(source) {
    try {
      logger.info(`Crawling ${source.name}...`);

      const response = await this.fetchWithRetry(source.url);
      const $ = cheerio.load(response.data);

      const articleLinks = [];
      $(source.selectors.articles).each((i, elem) => {
        const title = $(elem).find(source.selectors.title).text().trim();
        let link = $(elem).find(source.selectors.link).attr('href');

        if (link && !link.startsWith('http')) {
          const baseUrl = new URL(source.url).origin;
          link = new URL(link, baseUrl).href;
        }

        if (title && link && !link.includes('#') && !link.includes('video')) {
          articleLinks.push({ title, url: link, source: source.name });
        }
      });

      logger.info(`Found ${articleLinks.length} articles from ${source.name}`);

      const limit = pLimit(3);
      const articles = await Promise.all(
        articleLinks.slice(0, 15).map(link =>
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

      const contentSelector = source.selectors.content;
      const content = $(contentSelector).text().trim();

      if (!content || content.length < 100) {
        return null;
      }

      const summary = await generateSummary(content);

      return {
        title: articleMeta.title,
        url: articleMeta.url,
        content: content,
        summary: summary,
        source: articleMeta.source,
        sourceType: 'news',
        publishedAt: new Date(),
        fetchedAt: new Date(),
        topics: this.extractTopics(content),
        author: $('meta[name="author"]').attr('content') || 'Unknown',
        language: 'en',
        contentHash: this.generateHash(content)
      };
    } catch (error) {
      logger.error(`Error fetching ${articleMeta.url}:`, error.message);
      return null;
    }
  }
}

export default NewsCrawler;
