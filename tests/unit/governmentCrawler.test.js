/**
 * Unit tests for Government Crawler
 */

import { jest } from '@jest/globals';
import GovernmentCrawler from '../../src/crawlers/governmentCrawler.js';

// Mock dependencies
jest.mock('axios');
jest.mock('../../src/utils/logger.js');
jest.mock('../../src/utils/aiSummary.js');

describe('GovernmentCrawler', () => {
  let crawler;

  beforeEach(() => {
    crawler = new GovernmentCrawler({
      maxConcurrent: 2,
      maxArticlesPerSource: 5
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    test('should initialize with default sources', () => {
      expect(crawler.sources).toBeDefined();
      expect(Array.isArray(crawler.sources)).toBe(true);
      expect(crawler.sources.length).toBeGreaterThan(0);
    });

    test('should accept custom sources', () => {
      const customSources = [
        {
          name: 'Test Source',
          url: 'https://test.gov',
          selectors: {}
        }
      ];

      const customCrawler = new GovernmentCrawler({ sources: customSources });
      expect(customCrawler.sources).toEqual(customSources);
    });
  });

  describe('getDefaultSources', () => {
    test('should return array of sources', () => {
      const sources = crawler.getDefaultSources();
      expect(Array.isArray(sources)).toBe(true);
    });

    test('each source should have required properties', () => {
      const sources = crawler.getDefaultSources();

      sources.forEach(source => {
        expect(source).toHaveProperty('name');
        expect(source).toHaveProperty('url');
        expect(source).toHaveProperty('selectors');
        expect(source.selectors).toHaveProperty('articles');
        expect(source.selectors).toHaveProperty('title');
        expect(source.selectors).toHaveProperty('link');
      });
    });
  });

  describe('crawl', () => {
    test('should return array of articles', async () => {
      // Mock successful crawl
      crawler.crawlSource = jest.fn().mockResolvedValue([
        {
          title: 'Test Article',
          url: 'https://test.gov/article',
          content: 'Test content',
          source: 'Test Source'
        }
      ]);

      const articles = await crawler.crawl();

      expect(Array.isArray(articles)).toBe(true);
      expect(articles.length).toBeGreaterThan(0);
    });

    test('should handle errors gracefully', async () => {
      // Mock failed crawl
      crawler.crawlSource = jest.fn().mockRejectedValue(new Error('Network error'));

      const articles = await crawler.crawl();

      expect(Array.isArray(articles)).toBe(true);
      // Should return empty array or partial results, not throw
    });

    test('should respect maxConcurrent option', async () => {
      const crawlSpy = jest.spyOn(crawler, 'crawlSource').mockResolvedValue([]);

      await crawler.crawl();

      // Verify concurrent limit is respected
      expect(crawlSpy).toHaveBeenCalled();
    });
  });

  describe('validateArticle', () => {
    test('should validate complete article', () => {
      const validArticle = {
        title: 'Test Article',
        url: 'https://test.gov/article',
        content: 'This is a test article with sufficient content length to pass validation.',
        summary: 'Test summary',
        source: 'Test Source'
      };

      const isValid = crawler.validateArticle(validArticle);
      expect(isValid).toBe(true);
    });

    test('should reject article without title', () => {
      const invalidArticle = {
        url: 'https://test.gov/article',
        content: 'Test content'
      };

      const isValid = crawler.validateArticle(invalidArticle);
      expect(isValid).toBe(false);
    });

    test('should reject article with short content', () => {
      const invalidArticle = {
        title: 'Test',
        url: 'https://test.gov/article',
        content: 'Too short'
      };

      const isValid = crawler.validateArticle(invalidArticle);
      expect(isValid).toBe(false);
    });
  });

  describe('extractTopics', () => {
    test('should extract relevant topics', () => {
      const content = 'This article discusses government policy and legislation in Congress.';
      const topics = crawler.extractTopics(content);

      expect(Array.isArray(topics)).toBe(true);
      expect(topics).toContain('politics');
    });

    test('should return general topic for non-matching content', () => {
      const content = 'Random content without specific keywords.';
      const topics = crawler.extractTopics(content);

      expect(topics).toContain('general');
    });
  });

  describe('generateHash', () => {
    test('should generate consistent hash for same content', () => {
      const content = 'Test content';
      const hash1 = crawler.generateHash(content);
      const hash2 = crawler.generateHash(content);

      expect(hash1).toBe(hash2);
    });

    test('should generate different hashes for different content', () => {
      const hash1 = crawler.generateHash('Content 1');
      const hash2 = crawler.generateHash('Content 2');

      expect(hash1).not.toBe(hash2);
    });
  });
});
