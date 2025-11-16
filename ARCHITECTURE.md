# SynthoraAI Crawler Architecture

## Overview

This document describes the architecture of the SynthoraAI candidate crawlers repository, which provides production-ready crawlers for aggregating government and news content.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     SynthoraAI Crawlers                         │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Crawler Orchestrator                        │  │
│  │  - Coordinates all crawlers                              │  │
│  │  - Manages execution flow                                │  │
│  │  - Handles deduplication                                 │  │
│  └─────────────┬────────────────────────────────────────────┘  │
│                │                                                │
│       ┌────────┴────────┬──────────┬──────────┬──────────┐     │
│       │                 │          │          │          │     │
│  ┌────▼────┐  ┌────────▼──┐  ┌────▼───┐  ┌──▼────┐  ┌──▼───┐ │
│  │  Gov    │  │   News    │  │  RSS   │  │  API  │  │ Sem  │ │
│  │ Crawler │  │  Crawler  │  │Crawler │  │Crawler│  │Crawl │ │
│  └────┬────┘  └────────┬──┘  └────┬───┘  └──┬────┘  └──┬───┘ │
│       │                │          │          │          │     │
│       └────────┬───────┴──────────┴──────────┴──────────┘     │
│                │                                                │
│         ┌──────▼──────┐                                         │
│         │ Base Crawler│                                         │
│         │  - Retry    │                                         │
│         │  - Rate Lmt │                                         │
│         │  - Robots.txt│                                        │
│         └──────┬──────┘                                         │
│                │                                                │
│       ┌────────┴────────┬──────────┬──────────┐                │
│       │                 │          │          │                │
│  ┌────▼────┐  ┌────────▼──┐  ┌────▼───┐  ┌──▼────┐            │
│  │  Logger │  │    AI     │  │MongoDB │  │Backend│            │
│  │         │  │  Summary  │  │        │  │ Client│            │
│  └─────────┘  └───────────┘  └────────┘  └───────┘            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Component Architecture

### 1. Crawler Orchestrator (`src/index.js`)

**Responsibilities:**
- Initialize and coordinate all crawler types
- Manage parallel execution
- Handle deduplication across sources
- Aggregate results
- Send to backend and database

**Key Features:**
- Runs crawlers in parallel using `Promise.allSettled`
- Deduplicates based on URL and content hash
- Provides detailed statistics
- Error isolation (one crawler failure doesn't affect others)

### 2. Base Crawler (`src/crawlers/baseCrawler.js`)

**Abstract base class providing:**

```javascript
class BaseCrawler {
  - fetchWithRetry()      // Retry logic with exponential backoff
  - checkRobotsTxt()      // Respect robots.txt
  - generateHash()        // Content deduplication
  - extractTopics()       // Simple topic extraction
  - validateArticle()     // Article validation
  - parseDate()           // Date parsing
  - sanitizeText()        // Text cleaning
}
```

**Design Pattern:** Template Method Pattern
- Defines common behavior
- Subclasses implement `crawl()` method

### 3. Specialized Crawlers

#### Government Crawler (`governmentCrawler.js`)

**Target Sources:**
- White House (whitehouse.gov)
- Department of State (state.gov)
- Congress.gov
- Federal Register

**Architecture:**
```
1. Fetch listing page
2. Extract article links using Cheerio
3. Fetch full articles in parallel (rate-limited)
4. Extract content using CSS selectors
5. Generate AI summaries
6. Return structured data
```

**Selectors Configuration:**
```javascript
{
  name: 'Source Name',
  url: 'https://...',
  selectors: {
    articles: '.article-list',
    title: 'h3 a',
    link: 'h3 a',
    date: 'time',
    content: '.article-body'
  }
}
```

#### News Crawler (`newsCrawler.js`)

**Dual Strategy:**
1. **NewsAPI Integration** (Primary)
   - Fast, reliable
   - Structured data
   - 50+ sources

2. **Web Scraping** (Fallback)
   - Direct crawling when API unavailable
   - Cheerio-based extraction

**Architecture:**
```
NewsAPI Available?
├─ Yes → Fetch from API
│        ├─ Get top headlines
│        ├─ Generate AI summaries
│        └─ Return articles
│
└─ No → Web Scraping
         ├─ Crawl each source
         ├─ Extract with Cheerio
         ├─ Generate summaries
         └─ Return articles
```

#### RSS Crawler (`rssCrawler.js`)

**Architecture:**
```
1. Parse RSS/Atom feeds using rss-parser
2. Extract items (title, link, content, date)
3. Clean HTML tags
4. Generate AI summaries
5. Extract images from enclosures
6. Return articles
```

**Supported Formats:**
- RSS 2.0
- Atom
- RSS 1.0
- Custom fields (content:encoded, media:content)

#### Dynamic Crawler (`dynamicCrawler.js`)

**Purpose:** Handle JavaScript-rendered SPAs

**Technology:** Puppeteer

**Architecture:**
```
1. Launch headless browser
2. Navigate to page
3. Wait for content to load (waitForSelector)
4. Handle infinite scroll (optional)
5. Extract content from rendered DOM
6. Close browser
7. Generate summaries
8. Return articles
```

**Use Cases:**
- Single Page Applications (SPAs)
- AJAX-loaded content
- Lazy-loaded articles
- JavaScript-heavy sites

#### API Crawler (`apiCrawler.js`)

**Supported APIs:**
- NewsAPI
- The Guardian API
- New York Times API
- Congress.gov API

**Architecture:**
```
For each enabled API:
  1. Check API key availability
  2. Make authenticated request
  3. Parse JSON response
  4. Transform to standard format
  5. Generate enhanced summaries
  6. Return articles
```

**Error Handling:**
- API key rotation
- Rate limit handling
- Graceful degradation

#### Semantic Crawler (`semanticCrawler.js`)

**Purpose:** Intelligent content filtering using NLP

**Architecture:**
```
1. Collect articles from other crawlers
2. Score relevance using:
   ├─ Topic matching
   ├─ Entity extraction
   ├─ Recency scoring
   └─ Source credibility
3. Filter by relevance threshold
4. Enrich with semantic data:
   ├─ Named entities (people, places, orgs)
   ├─ Keywords (TF-IDF)
   ├─ Sentiment analysis
   └─ Classification
5. Return top N most relevant articles
```

**NLP Features:**
- Entity extraction (Compromise.js)
- TF-IDF keyword extraction (Natural)
- Sentiment analysis (AFINN)
- Cosine similarity for finding related articles

## Data Flow

### Article Processing Pipeline

```
┌─────────────┐
│  Crawlers   │
│  (6 types)  │
└──────┬──────┘
       │
       │ Raw HTML/JSON
       ▼
┌─────────────┐
│   Content   │
│ Extraction  │
└──────┬──────┘
       │
       │ Plain Text
       ▼
┌─────────────┐
│     AI      │
│Summarization│
└──────┬──────┘
       │
       │ Summaries
       ▼
┌─────────────┐
│  Semantic   │
│  Enrichment │
└──────┬──────┘
       │
       │ Enriched Articles
       ▼
┌─────────────┐
│Deduplication│
└──────┬──────┘
       │
       │ Unique Articles
       ▼
┌─────────────┬──────────────┐
│   MongoDB   │   Backend    │
│   Storage   │     API      │
└─────────────┴──────────────┘
```

### Article Data Model

```javascript
{
  title: String,              // Article title
  url: String,                // Unique URL
  content: String,            // Full article text
  summary: String,            // AI-generated summary
  source: String,             // Source name
  sourceType: String,         // 'government' | 'news'
  publishedAt: Date,          // Publication date
  fetchedAt: Date,            // Crawl timestamp
  topics: [String],           // Topic tags
  author: String,             // Author name
  imageUrl: String,           // Featured image
  language: String,           // Language code
  contentHash: String,        // MD5 hash for deduplication
  relevanceScore: Number,     // 0-1 relevance score
  entities: {                 // Named entities
    people: [String],
    places: [String],
    organizations: [String],
    dates: [String]
  },
  keywords: [String],         // TF-IDF keywords
  sentiment: {                // Sentiment analysis
    score: Number,
    label: String
  }
}
```

## Concurrency & Performance

### Concurrency Control

**p-limit**: Controls concurrent requests
```javascript
const limit = pLimit(5); // Max 5 concurrent
const promises = urls.map(url =>
  limit(() => fetchArticle(url))
);
```

### Rate Limiting

**Strategies:**
1. **Global Rate Limit**: Delay between requests
2. **Per-Source Rate Limit**: Respect individual site limits
3. **API Rate Limits**: Token bucket algorithm

### Retry Logic

**p-retry**: Exponential backoff
```javascript
await pRetry(
  () => fetchArticle(url),
  {
    retries: 3,
    factor: 2,
    minTimeout: 1000
  }
);
```

### Batch Processing

**AI Summarization Batching:**
```javascript
for (let i = 0; i < articles.length; i += batchSize) {
  const batch = articles.slice(i, i + batchSize);
  await Promise.all(batch.map(summarize));
  await sleep(1000); // Rate limit between batches
}
```

## Error Handling

### Error Hierarchy

```
CrawlerError
├─ NetworkError
│  ├─ TimeoutError
│  ├─ ConnectionError
│  └─ DNSError
├─ ParsingError
│  ├─ InvalidHTMLError
│  └─ SelectorNotFoundError
├─ RateLimitError
└─ ValidationError
```

### Error Recovery Strategies

1. **Retry with Exponential Backoff**
   - Network errors
   - Temporary failures
   - Rate limits

2. **Fallback to Alternative Methods**
   - API → Web scraping
   - Axios → Puppeteer

3. **Graceful Degradation**
   - Skip AI summary if fails
   - Use description as fallback
   - Continue with partial data

4. **Error Isolation**
   - One crawler failure doesn't affect others
   - Use `Promise.allSettled` not `Promise.all`

## Scalability

### Horizontal Scaling

**Distributed Crawling:**
```
┌────────────┐  ┌────────────┐  ┌────────────┐
│ Crawler 1  │  │ Crawler 2  │  │ Crawler 3  │
│ (Gov sites)│  │(News APIs) │  │(RSS Feeds) │
└─────┬──────┘  └─────┬──────┘  └─────┬──────┘
      │               │               │
      └───────────────┼───────────────┘
                      │
              ┌───────▼────────┐
              │  Shared Queue  │
              │   (Redis/SQS)  │
              └────────────────┘
```

### Vertical Scaling

**Optimization Strategies:**
- Increase concurrent requests
- Batch processing
- Caching (robots.txt, DNS)
- Connection pooling

### Cloud Deployment

**Serverless Options:**
- AWS Lambda + SQS
- Vercel Serverless Functions
- Google Cloud Functions

**Containerized Options:**
- Docker + Kubernetes
- AWS ECS
- Google Cloud Run

## Monitoring & Observability

### Logging

**Winston Logger:**
- Structured JSON logs
- Multiple transports (console, file)
- Log levels (error, warn, info, debug)
- Log rotation

### Metrics

**Key Metrics:**
- Articles crawled per hour
- Success/failure rates
- Response times (p50, p95, p99)
- AI API usage
- Error rates by type

### Alerts

**Alert Conditions:**
- Crawler failure > 3 consecutive runs
- Error rate > 50%
- Response time > 30s
- No articles found
- API quota exceeded

## Security

### Best Practices

1. **API Key Management**
   - Environment variables
   - Key rotation
   - Never commit to git

2. **Robots.txt Compliance**
   - Check before crawling
   - Respect crawl delays
   - Identify bot properly

3. **Rate Limiting**
   - Avoid DDoS-like behavior
   - Respect site resources
   - Implement backoff

4. **Content Validation**
   - Sanitize extracted text
   - Validate URLs
   - Check content length

5. **Error Exposure**
   - Don't expose stack traces
   - Log securely
   - Sanitize error messages

## Testing Strategy

### Unit Tests

- Individual crawler methods
- Utility functions
- Data transformations

### Integration Tests

- End-to-end crawler workflows
- Database operations
- API integrations

### E2E Tests

- Full pipeline execution
- Multi-crawler orchestration
- Backend integration

## Future Enhancements

### Planned Features

1. **Machine Learning**
   - Article quality scoring
   - Duplicate detection (semantic)
   - Topic classification (fine-tuned)

2. **Advanced NLP**
   - Entity linking (Wikidata)
   - Fact extraction
   - Claim verification

3. **Performance**
   - Redis caching layer
   - CDN for static content
   - Database query optimization

4. **Monitoring**
   - Prometheus metrics
   - Grafana dashboards
   - Alert management

5. **Content Types**
   - PDF extraction
   - Video transcription
   - Image analysis

## References

- [SynthoraAI Main Repository](https://github.com/hoangsonww/AI-Gov-Content-Curator)
- [Cheerio Documentation](https://cheerio.js.org/)
- [Puppeteer Documentation](https://pptr.dev/)
- [Google Generative AI](https://ai.google.dev/)

---

**Last Updated:** 2025-01-16
**Version:** 1.0.0
