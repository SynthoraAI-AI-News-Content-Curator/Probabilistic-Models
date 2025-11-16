/**
 * RSS Feed Crawler - Parses RSS/Atom feeds from various sources
 */

import Parser from 'rss-parser';
import { logger } from '../utils/logger.js';
import { generateSummary } from '../utils/aiSummary.js';
import { BaseCrawler } from './baseCrawler.js';
import pLimit from 'p-limit';

class RSSCrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    this.parser = new Parser({
      customFields: {
        item: ['content:encoded', 'media:content']
      }
    });
    this.feeds = options.feeds || this.getDefaultFeeds();
  }

  /**
   * Get default RSS feeds
   */
  getDefaultFeeds() {
    return [
      {
        name: 'White House RSS',
        url: 'https://www.whitehouse.gov/feed/',
        source: 'whitehouse.gov'
      },
      {
        name: 'State Department RSS',
        url: 'https://www.state.gov/rss-feed/press-releases/feed/',
        source: 'state.gov'
      },
      {
        name: 'Federal Register RSS',
        url: 'https://www.federalregister.gov/api/v1/documents.rss',
        source: 'federalregister.gov'
      },
      {
        name: 'BBC News RSS',
        url: 'http://feeds.bbci.co.uk/news/rss.xml',
        source: 'bbc.com'
      },
      {
        name: 'Reuters Top News',
        url: 'https://www.reutersagency.com/feed/?taxonomy=best-topics&post_type=best',
        source: 'reuters.com'
      },
      {
        name: 'AP Top News',
        url: 'https://rsshub.app/apnews/topics/apf-topnews',
        source: 'apnews.com'
      },
      {
        name: 'NASA RSS',
        url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
        source: 'nasa.gov'
      },
      {
        name: 'NPR News',
        url: 'https://feeds.npr.org/1001/rss.xml',
        source: 'npr.org'
      }
    ];
  }

  /**
   * Crawl all RSS feeds
   */
  async crawl() {
    logger.info(`📡 Starting RSS crawler for ${this.feeds.length} feeds`);

    const limit = pLimit(this.options.maxConcurrent || 5);
    const promises = this.feeds.map(feed =>
      limit(() => this.parseFeed(feed))
    );

    const results = await Promise.allSettled(promises);
    const articles = results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value);

    logger.info(`✅ RSS crawler completed: ${articles.length} articles`);
    return articles;
  }

  /**
   * Parse a single RSS feed
   */
  async parseFeed(feedConfig) {
    try {
      logger.info(`Parsing feed: ${feedConfig.name}`);

      const feed = await this.parser.parseURL(feedConfig.url);
      const articles = [];

      for (const item of feed.items.slice(0, this.options.maxArticlesPerSource || 30)) {
        try {
          const article = await this.processItem(item, feedConfig);
          if (article && this.validateArticle(article)) {
            articles.push(article);
          }
        } catch (error) {
          logger.warn(`Error processing RSS item: ${item.title}`, error.message);
        }
      }

      logger.info(`✅ Parsed ${articles.length} articles from ${feedConfig.name}`);
      return articles;
    } catch (error) {
      logger.error(`Error parsing feed ${feedConfig.name}:`, error.message);
      return [];
    }
  }

  /**
   * Process a single RSS item
   */
  async processItem(item, feedConfig) {
    // Extract content (try different fields)
    let content = item['content:encoded'] ||
                  item.content ||
                  item.contentSnippet ||
                  item.summary ||
                  item.description ||
                  '';

    // Clean HTML tags if present
    content = this.stripHtml(content);

    if (!content || content.length < this.options.minArticleLength) {
      logger.warn(`Skipping item (too short): ${item.title}`);
      return null;
    }

    // Generate AI summary
    let summary = '';
    try {
      summary = await generateSummary(content);
    } catch (error) {
      logger.warn(`Summary generation failed for ${item.title}`);
      summary = content.substring(0, 200) + '...';
    }

    // Extract image URL
    const imageUrl = item.enclosure?.url ||
                     item['media:content']?.$ ||
                     this.extractImageFromContent(item.description);

    return {
      title: this.sanitizeText(item.title),
      url: item.link || item.guid,
      content: content,
      summary: summary,
      source: feedConfig.source,
      sourceType: this.determineSourceType(feedConfig.source),
      publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      fetchedAt: new Date(),
      topics: this.extractTopics(content),
      author: item.creator || item.author || 'Unknown',
      imageUrl: imageUrl,
      language: 'en',
      contentHash: this.generateHash(content),
      categories: item.categories || []
    };
  }

  /**
   * Strip HTML tags from text
   */
  stripHtml(html) {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
  }

  /**
   * Extract image URL from HTML content
   */
  extractImageFromContent(html) {
    if (!html) return null;

    const imgMatch = html.match(/<img[^>]+src="([^">]+)"/i);
    return imgMatch ? imgMatch[1] : null;
  }

  /**
   * Determine source type based on domain
   */
  determineSourceType(source) {
    const govDomains = ['gov', 'mil'];
    const isGov = govDomains.some(domain => source.includes(domain));
    return isGov ? 'government' : 'news';
  }
}

export default RSSCrawler;
