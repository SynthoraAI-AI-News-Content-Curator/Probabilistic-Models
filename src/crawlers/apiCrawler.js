/**
 * API-Based Crawler - Integrates with public news and government APIs
 * Supports: NewsAPI, Guardian, NYT, Congress.gov API, etc.
 */

import axios from 'axios';
import { logger } from '../utils/logger.js';
import { generateSummary } from '../utils/aiSummary.js';
import { BaseCrawler } from './baseCrawler.js';

class APICrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    this.apis = this.getAPIs();
  }

  /**
   * Get API configurations
   */
  getAPIs() {
    return {
      newsapi: {
        name: 'NewsAPI',
        baseUrl: 'https://newsapi.org/v2',
        key: process.env.NEWS_API_KEY,
        enabled: !!process.env.NEWS_API_KEY
      },
      guardian: {
        name: 'The Guardian',
        baseUrl: 'https://content.guardianapis.com',
        key: process.env.GUARDIAN_API_KEY,
        enabled: !!process.env.GUARDIAN_API_KEY
      },
      nyt: {
        name: 'New York Times',
        baseUrl: 'https://api.nytimes.com/svc',
        key: process.env.NYT_API_KEY,
        enabled: !!process.env.NYT_API_KEY
      },
      congress: {
        name: 'Congress.gov',
        baseUrl: 'https://api.congress.gov/v3',
        key: process.env.CONGRESS_API_KEY,
        enabled: !!process.env.CONGRESS_API_KEY
      }
    };
  }

  /**
   * Crawl all enabled APIs
   */
  async crawl() {
    logger.info('🔌 Starting API crawler');

    const articles = [];
    const enabledAPIs = Object.entries(this.apis).filter(([, api]) => api.enabled);

    logger.info(`Found ${enabledAPIs.length} enabled APIs`);

    for (const [name, api] of enabledAPIs) {
      try {
        const apiArticles = await this[`fetch${name.charAt(0).toUpperCase() + name.slice(1)}`](api);
        articles.push(...apiArticles);
      } catch (error) {
        logger.error(`Error fetching from ${api.name}:`, error.message);
      }
    }

    logger.info(`✅ API crawler completed: ${articles.length} articles`);
    return articles;
  }

  /**
   * Fetch from NewsAPI
   */
  async fetchNewsapi(api) {
    try {
      logger.info(`Fetching from ${api.name}...`);

      const response = await axios.get(`${api.baseUrl}/top-headlines`, {
        params: {
          apiKey: api.key,
          country: 'us',
          pageSize: 50
        }
      });

      const articles = await Promise.all(
        response.data.articles.map(async article => {
          let summary = article.description;

          if (article.content) {
            try {
              summary = await generateSummary(article.content);
            } catch (error) {
              logger.warn(`Summary generation failed: ${article.title}`);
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

      logger.info(`✅ Fetched ${articles.length} from NewsAPI`);
      return articles;
    } catch (error) {
      logger.error('NewsAPI error:', error.message);
      return [];
    }
  }

  /**
   * Fetch from The Guardian API
   */
  async fetchGuardian(api) {
    try {
      logger.info(`Fetching from ${api.name}...`);

      const response = await axios.get(`${api.baseUrl}/search`, {
        params: {
          'api-key': api.key,
          'show-fields': 'bodyText,thumbnail',
          'page-size': 50
        }
      });

      const articles = await Promise.all(
        response.data.response.results.map(async article => {
          const content = article.fields?.bodyText || '';
          let summary = '';

          if (content) {
            try {
              summary = await generateSummary(content);
            } catch (error) {
              logger.warn(`Summary generation failed: ${article.webTitle}`);
              summary = content.substring(0, 200) + '...';
            }
          }

          return {
            title: article.webTitle,
            url: article.webUrl,
            content: content,
            summary: summary,
            source: 'The Guardian',
            sourceType: 'news',
            publishedAt: new Date(article.webPublicationDate),
            fetchedAt: new Date(),
            topics: [article.sectionName.toLowerCase()],
            author: 'Guardian Staff',
            imageUrl: article.fields?.thumbnail,
            language: 'en',
            contentHash: this.generateHash(content)
          };
        })
      );

      logger.info(`✅ Fetched ${articles.length} from Guardian`);
      return articles;
    } catch (error) {
      logger.error('Guardian API error:', error.message);
      return [];
    }
  }

  /**
   * Fetch from New York Times API
   */
  async fetchNyt(api) {
    try {
      logger.info(`Fetching from ${api.name}...`);

      const response = await axios.get(`${api.baseUrl}/topstories/v2/home.json`, {
        params: {
          'api-key': api.key
        }
      });

      const articles = await Promise.all(
        response.data.results.slice(0, 30).map(async article => {
          const content = article.abstract || '';
          let summary = '';

          if (content) {
            try {
              summary = await generateSummary(content);
            } catch (error) {
              summary = content;
            }
          }

          return {
            title: article.title,
            url: article.url,
            content: content,
            summary: summary,
            source: 'New York Times',
            sourceType: 'news',
            publishedAt: new Date(article.published_date),
            fetchedAt: new Date(),
            topics: [article.section.toLowerCase()],
            author: article.byline || 'NYT Staff',
            imageUrl: article.multimedia?.[0]?.url,
            language: 'en',
            contentHash: this.generateHash(content)
          };
        })
      );

      logger.info(`✅ Fetched ${articles.length} from NYT`);
      return articles;
    } catch (error) {
      logger.error('NYT API error:', error.message);
      return [];
    }
  }

  /**
   * Fetch from Congress.gov API
   */
  async fetchCongress(api) {
    try {
      logger.info(`Fetching from ${api.name}...`);

      const response = await axios.get(`${api.baseUrl}/bill`, {
        params: {
          'api_key': api.key,
          format: 'json',
          limit: 50
        }
      });

      const articles = response.data.bills.map(bill => ({
        title: bill.title,
        url: `https://www.congress.gov/bill/${bill.congress}th-congress/${bill.type.toLowerCase()}/${bill.number}`,
        content: bill.title,
        summary: bill.title,
        source: 'Congress.gov',
        sourceType: 'government',
        publishedAt: new Date(bill.updateDate),
        fetchedAt: new Date(),
        topics: ['politics', 'legislation'],
        author: 'U.S. Congress',
        language: 'en',
        contentHash: this.generateHash(bill.title)
      }));

      logger.info(`✅ Fetched ${articles.length} from Congress.gov`);
      return articles;
    } catch (error) {
      logger.error('Congress API error:', error.message);
      return [];
    }
  }
}

export default APICrawler;
