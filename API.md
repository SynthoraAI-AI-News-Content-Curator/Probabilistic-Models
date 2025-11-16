# API Documentation - SynthoraAI Crawlers

This document describes the internal API and interfaces of the SynthoraAI crawler system.

## Table of Contents

- [Crawler APIs](#crawler-apis)
- [Utility APIs](#utility-apis)
- [Data Models](#data-models)
- [Error Handling](#error-handling)
- [Usage Examples](#usage-examples)

## Crawler APIs

### BaseCrawler

Base class for all crawlers providing common functionality.

#### Constructor

```javascript
new BaseCrawler(options)
```

**Parameters:**
- `options` (Object): Configuration options
  - `maxConcurrent` (Number): Maximum concurrent requests (default: 5)
  - `timeout` (Number): Request timeout in ms (default: 30000)
  - `retryAttempts` (Number): Number of retry attempts (default: 3)
  - `rateLimit` (Number): Delay between requests in ms (default: 1000)
  - `minArticleLength` (Number): Minimum article length (default: 100)
  - `maxArticleLength` (Number): Maximum article length (default: 50000)
  - `maxArticlesPerSource` (Number): Max articles per source (default: 50)
  - `userAgent` (String): User agent string

**Example:**
```javascript
const crawler = new BaseCrawler({
  maxConcurrent: 10,
  timeout: 60000,
  retryAttempts: 5
});
```

#### Methods

##### fetchWithRetry(url, options)

Fetch URL with automatic retry and rate limiting.

```javascript
async fetchWithRetry(url, options = {})
```

**Returns:** Promise<AxiosResponse>

**Example:**
```javascript
const response = await crawler.fetchWithRetry('https://example.com');
console.log(response.data);
```

##### checkRobotsTxt(url)

Check if URL is allowed by robots.txt.

```javascript
async checkRobotsTxt(url)
```

**Returns:** Promise<Boolean>

##### generateHash(content)

Generate MD5 hash for content deduplication.

```javascript
generateHash(content)
```

**Returns:** String (MD5 hash)

##### extractTopics(content)

Extract topics from content using keyword matching.

```javascript
extractTopics(content)
```

**Returns:** Array<String> (topic names)

##### validateArticle(article)

Validate article structure and content.

```javascript
validateArticle(article)
```

**Returns:** Boolean

### GovernmentCrawler

Crawls official government websites.

#### Constructor

```javascript
new GovernmentCrawler(options)
```

**Additional Options:**
- `sources` (Array): Custom source configurations

**Example:**
```javascript
const crawler = new GovernmentCrawler({
  sources: [
    {
      name: 'White House',
      url: 'https://www.whitehouse.gov/briefing-room/',
      selectors: {
        articles: '.briefing-statement',
        title: 'h3 a',
        link: 'h3 a',
        date: 'time',
        content: '.body-content'
      }
    }
  ]
});
```

#### Methods

##### crawl()

Crawl all configured government sources.

```javascript
async crawl()
```

**Returns:** Promise<Array<Article>>

**Example:**
```javascript
const articles = await crawler.crawl();
console.log(`Fetched ${articles.length} government articles`);
```

##### crawlSource(source)

Crawl a specific government source.

```javascript
async crawlSource(source)
```

**Parameters:**
- `source` (Object): Source configuration

**Returns:** Promise<Array<Article>>

### NewsCrawler

Aggregates news from multiple outlets.

#### Constructor

```javascript
new NewsCrawler(options)
```

**Options:**
- `apiKey` (String): NewsAPI key
- `sources` (Array): News source configurations

#### Methods

##### crawl()

Crawl all configured news sources.

```javascript
async crawl()
```

**Returns:** Promise<Array<Article>>

##### fetchFromNewsAPI()

Fetch articles from NewsAPI.

```javascript
async fetchFromNewsAPI()
```

**Returns:** Promise<Array<Article>>

**Example:**
```javascript
const crawler = new NewsCrawler({ apiKey: 'your-key' });
const articles = await crawler.fetchFromNewsAPI();
```

### RSSCrawler

Parses RSS and Atom feeds.

#### Constructor

```javascript
new RSSCrawler(options)
```

**Options:**
- `feeds` (Array): RSS feed configurations

#### Methods

##### crawl()

Parse all configured feeds.

```javascript
async crawl()
```

**Returns:** Promise<Array<Article>>

##### parseFeed(feedConfig)

Parse a single RSS feed.

```javascript
async parseFeed(feedConfig)
```

**Parameters:**
- `feedConfig` (Object): Feed configuration
  - `name` (String): Feed name
  - `url` (String): Feed URL
  - `source` (String): Source identifier

**Returns:** Promise<Array<Article>>

**Example:**
```javascript
const articles = await crawler.parseFeed({
  name: 'White House RSS',
  url: 'https://www.whitehouse.gov/feed/',
  source: 'whitehouse.gov'
});
```

### DynamicCrawler

Handles JavaScript-rendered content using Puppeteer.

#### Constructor

```javascript
new DynamicCrawler(options)
```

**Options:**
- `headless` (Boolean): Run headless browser (default: true)

#### Methods

##### init()

Initialize Puppeteer browser.

```javascript
async init()
```

##### close()

Close Puppeteer browser.

```javascript
async close()
```

##### crawlDynamic(source)

Crawl a dynamic website.

```javascript
async crawlDynamic(source)
```

**Parameters:**
- `source` (Object): Source configuration
  - `url` (String): Page URL
  - `waitFor` (String): CSS selector to wait for
  - `articleSelector` (String): Article selector
  - `linkSelector` (String): Link selector

**Returns:** Promise<Array<Article>>

**Example:**
```javascript
const crawler = new DynamicCrawler();
await crawler.init();

const articles = await crawler.crawlDynamic({
  url: 'https://example.com',
  waitFor: 'article',
  articleSelector: 'article',
  linkSelector: 'h2 a'
});

await crawler.close();
```

### APICrawler

Integrates with public APIs.

#### Methods

##### crawl()

Fetch from all enabled APIs.

```javascript
async crawl()
```

**Returns:** Promise<Array<Article>>

### SemanticCrawler

Intelligent content discovery using NLP.

#### Constructor

```javascript
new SemanticCrawler(options)
```

**Options:**
- `topics` (Array<String>): Topics of interest

#### Methods

##### crawl()

Crawl with semantic filtering.

```javascript
async crawl()
```

**Returns:** Promise<Array<Article>>

##### scoreRelevance(article)

Score article relevance.

```javascript
scoreRelevance(article)
```

**Returns:** Number (0-1)

##### extractEntities(text)

Extract named entities.

```javascript
extractEntities(text)
```

**Returns:** Object with entities

## Utility APIs

### Logger

Winston-based logger.

```javascript
import { logger } from './utils/logger.js';

logger.info('Information message');
logger.warn('Warning message');
logger.error('Error message', { error });
```

### AI Summary

Google Generative AI integration.

#### generateSummary(content, options)

Generate AI summary for content.

```javascript
import { generateSummary } from './utils/aiSummary.js';

const summary = await generateSummary(content, {
  maxLength: 200,
  model: 'gemini-pro'
});
```

**Parameters:**
- `content` (String): Article content
- `options` (Object): Optional configuration
  - `model` (String): AI model to use
  - `maxRetries` (Number): Max retry attempts

**Returns:** Promise<String> (summary text)

#### batchSummarize(articles, options)

Batch summarize multiple articles.

```javascript
const summarized = await batchSummarize(articles, {
  concurrency: 5
});
```

#### analyzeArticle(content)

Analyze article for topics, sentiment, entities.

```javascript
const analysis = await analyzeArticle(content);
// Returns: { topics, sentiment, entities, relevanceScore }
```

### Database

MongoDB integration.

#### connectDatabase()

Connect to MongoDB.

```javascript
import { connectDatabase } from './utils/database.js';

await connectDatabase();
```

#### saveArticles(articles)

Save articles to database.

```javascript
import { saveArticles } from './utils/database.js';

const result = await saveArticles(articles);
console.log(`Saved: ${result.saved}, Skipped: ${result.skipped}`);
```

**Returns:** Promise<Object>
```javascript
{
  saved: Number,
  skipped: Number,
  errors: Number
}
```

#### getArticles(filter, options)

Retrieve articles from database.

```javascript
const articles = await getArticles(
  { source: 'whitehouse.gov' },
  { limit: 10, sort: { publishedAt: -1 } }
);
```

### Backend Client

Integration with SynthoraAI backend API.

#### sendToBackend(articles)

Send articles to backend.

```javascript
import { sendToBackend } from './utils/backendClient.js';

const result = await sendToBackend(articles);
```

#### fetchFromBackend(options)

Fetch articles from backend.

```javascript
const data = await fetchFromBackend({
  page: 1,
  limit: 50,
  source: 'bbc.com'
});
```

#### healthCheck()

Check backend health.

```javascript
const health = await healthCheck();
console.log(health.status); // 'ok' or 'error'
```

## Data Models

### Article

```typescript
interface Article {
  title: string;                // Article title
  url: string;                  // Unique URL
  content: string;              // Full article text
  summary: string;              // AI-generated summary
  source: string;               // Source name
  sourceType: 'government' | 'news';
  publishedAt: Date;            // Publication date
  fetchedAt: Date;              // Crawl timestamp
  topics: string[];             // Topic tags
  author: string;               // Author name
  imageUrl?: string;            // Featured image
  language: string;             // Language code
  contentHash: string;          // MD5 hash
  relevanceScore?: number;      // 0-1 score
  entities?: {                  // Named entities
    people: string[];
    places: string[];
    organizations: string[];
    dates: string[];
  };
  keywords?: string[];          // TF-IDF keywords
  sentiment?: {                 // Sentiment analysis
    score: number;
    label: 'positive' | 'negative' | 'neutral';
  };
}
```

### Source Configuration

```typescript
interface SourceConfig {
  name: string;                 // Source name
  url: string;                  // Source URL
  selectors?: {                 // CSS selectors
    articles: string;
    title: string;
    link: string;
    date?: string;
    content: string;
  };
  newsApiId?: string;          // NewsAPI source ID
}
```

## Error Handling

All async methods throw errors that should be caught:

```javascript
try {
  const articles = await crawler.crawl();
} catch (error) {
  logger.error('Crawl failed:', error);
  // Handle error
}
```

### Error Types

- `NetworkError`: Network/connection issues
- `RateLimitError`: Rate limit exceeded
- `ValidationError`: Invalid data
- `ParsingError`: HTML/content parsing failed

## Usage Examples

### Basic Crawling

```javascript
import { GovernmentCrawler } from './src/crawlers/governmentCrawler.js';

const crawler = new GovernmentCrawler();
const articles = await crawler.crawl();

console.log(`Fetched ${articles.length} articles`);
```

### Custom Configuration

```javascript
const crawler = new GovernmentCrawler({
  maxConcurrent: 10,
  timeout: 60000,
  sources: [
    {
      name: 'Custom Source',
      url: 'https://example.gov',
      selectors: {
        articles: '.article',
        title: 'h2',
        link: 'a',
        content: '.content'
      }
    }
  ]
});
```

### Orchestrated Crawling

```javascript
import { CrawlerOrchestrator } from './src/index.js';

const orchestrator = new CrawlerOrchestrator();

// Run all crawlers
const articles = await orchestrator.runAll();

// Run specific crawler
const govArticles = await orchestrator.runCrawler('government');
```

### Saving to Database

```javascript
import { connectDatabase, saveArticles } from './src/utils/database.js';

await connectDatabase();
const result = await saveArticles(articles);
console.log(`Saved ${result.saved} articles`);
```

---

**Version:** 1.0.0
**Last Updated:** 2025-01-16
