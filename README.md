# SynthoraAI - Candidate Crawlers Repository

> **Comprehensive collection of production-ready crawlers for SynthoraAI - Synthesizing the world's news & information through AI** 🚀✨

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)

## 📋 Table of Contents

- [Overview](#overview)
- [SynthoraAI Project Background](#synthoraai-project-background)
- [Architecture](#architecture)
- [Crawler Types](#crawler-types)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Crawler Details](#crawler-details)
- [AI Integration](#ai-integration)
- [Testing](#testing)
- [Deployment](#deployment)
- [Best Practices](#best-practices)
- [Contributing](#contributing)
- [License](#license)

## 🌟 Overview

This repository contains a comprehensive collection of **production-ready crawlers** designed to support **SynthoraAI**, an AI-powered content curation platform that aggregates, summarizes, and presents curated government-related articles and news content to government officials and the public.

### Key Features

✅ **6 Specialized Crawlers** - Government sites, news APIs, RSS feeds, dynamic content, API-based sources, and semantic crawlers
✅ **AI-Powered Summarization** - Integration with Google Generative AI (Gemini) and OpenAI
✅ **Robust Error Handling** - Retry mechanisms, fallback strategies, rate limiting
✅ **Scalable Architecture** - Concurrent processing, queue management, distributed crawling
✅ **Production-Ready** - Logging, monitoring, testing, CI/CD integration
✅ **Compliance** - Respects robots.txt, rate limits, ethical crawling practices
✅ **Multi-Source Support** - Government websites, news outlets, RSS feeds, APIs

## 🎯 SynthoraAI Project Background

**SynthoraAI** is a comprehensive, AI-powered system designed to aggregate, summarize, and present curated government-related articles. The platform serves government staff and the public with up-to-date, concise, and accurate information.

### SynthoraAI System Components

1. **Backend** - RESTful API (Express.js + Next.js)
   - Article storage in MongoDB
   - AI summarization with Google Generative AI
   - User authentication & favorites
   - Scheduled updates via Vercel cron
   - Live: https://ai-content-curator-backend.vercel.app/

2. **Crawler** - Automated content aggregation
   - Static HTML parsing (Axios + Cheerio)
   - Dynamic content (Puppeteer fallback)
   - Scheduled daily runs
   - Live: https://ai-content-curator-crawler.vercel.app/

3. **Frontend** - Modern Next.js UI
   - Article browsing & filtering
   - User authentication
   - Dark mode support
   - Favorite articles
   - Live: https://synthoraai.vercel.app/

4. **Newsletter** - Daily email updates
   - Subscriber management
   - Latest article summaries
   - Resend API integration
   - Live: https://ai-content-curator-newsletters.vercel.app/

5. **Agentic AI Pipeline** - Multi-agent content processing
   - LangGraph orchestration
   - Content analysis & classification
   - Sentiment analysis
   - Quality assurance

### Mission

**"Synthesizing the world's news & information through AI"** - SynthoraAI aims to provide government officials with timely, accurate, and concise information from trusted sources, enabling better decision-making and public service.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    SynthoraAI Crawlers                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Government  │  │     News     │  │     RSS      │     │
│  │   Crawler    │  │   Crawler    │  │   Crawler    │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                  │                  │             │
│         └──────────────────┼──────────────────┘             │
│                            │                                │
│                    ┌───────▼────────┐                       │
│                    │  Orchestrator  │                       │
│                    └───────┬────────┘                       │
│                            │                                │
│         ┌──────────────────┼──────────────────┐             │
│         │                  │                  │             │
│  ┌──────▼───────┐  ┌──────▼───────┐  ┌──────▼───────┐     │
│  │   Dynamic    │  │     API      │  │   Semantic   │     │
│  │   Crawler    │  │   Crawler    │  │   Crawler    │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                  │                  │             │
│         └──────────────────┼──────────────────┘             │
│                            │                                │
│                    ┌───────▼────────┐                       │
│                    │   AI Pipeline  │                       │
│                    │  (Gemini/GPT)  │                       │
│                    └───────┬────────┘                       │
│                            │                                │
│                    ┌───────▼────────┐                       │
│                    │    MongoDB     │                       │
│                    │  (Articles DB) │                       │
│                    └────────────────┘                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🤖 Crawler Types

### 1. Government Crawler
- **Purpose**: Crawl official government websites
- **Sources**: White House, State.gov, Congress.gov, etc.
- **Technology**: Axios + Cheerio (static HTML)
- **Features**: Structured content extraction, metadata parsing

### 2. News Crawler
- **Purpose**: Aggregate news from major outlets
- **Sources**: BBC, NYT, Reuters, AP, etc.
- **Technology**: NewsAPI integration + web scraping
- **Features**: Article classification, deduplication

### 3. RSS Feed Crawler
- **Purpose**: Parse RSS/Atom feeds
- **Sources**: Government RSS feeds, news outlets
- **Technology**: rss-parser
- **Features**: Real-time updates, incremental crawling

### 4. Dynamic Content Crawler
- **Purpose**: Handle JavaScript-rendered content
- **Technology**: Puppeteer + Playwright
- **Features**: SPA support, lazy-loaded content

### 5. API-Based Crawler
- **Purpose**: Integrate with public APIs
- **Sources**: NewsAPI, Guardian API, etc.
- **Technology**: RESTful API clients
- **Features**: Rate limiting, pagination

### 6. Semantic Crawler
- **Purpose**: Intelligent content discovery
- **Technology**: NLP + LangChain
- **Features**: Topic modeling, entity extraction

## 📦 Installation

### Prerequisites

- Node.js 18+
- MongoDB 6+
- npm or yarn

### Quick Start

```bash
# Clone the repository
git clone https://github.com/SynthoraAI/Probabilistic-Models.git
cd Probabilistic-Models

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Run all crawlers
npm run crawl:all
```

## ⚙️ Configuration

Create a `.env` file in the root directory:

```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/synthoraai
MONGODB_DB_NAME=synthoraai

# AI API Keys
GOOGLE_AI_API_KEY=your_google_ai_key
GOOGLE_AI_API_KEY1=your_backup_key_1
GOOGLE_AI_API_KEY2=your_backup_key_2
OPENAI_API_KEY=your_openai_key

# News API Keys
NEWS_API_KEY=your_newsapi_key
NEWS_API_KEY1=your_backup_newsapi_key
GUARDIAN_API_KEY=your_guardian_key

# Crawler Configuration
CRAWL_URLS=https://www.whitehouse.gov/briefing-room/,https://www.state.gov/press-releases/
MAX_CONCURRENT_REQUESTS=5
REQUEST_TIMEOUT=30000
RETRY_ATTEMPTS=3
RATE_LIMIT_DELAY=1000

# AI Instructions
AI_INSTRUCTIONS=Summarize the articles concisely and naturally, focusing on key facts and implications for government officials.

# Backend API
AICC_API_URL=https://ai-content-curator-backend.vercel.app/

# Logging
LOG_LEVEL=info
LOG_FILE=logs/crawler.log
```

## 🚀 Usage

### Run Individual Crawlers

```bash
# Government crawler
npm run crawl:government

# News crawler
npm run crawl:news

# RSS crawler
npm run crawl:rss

# Dynamic content crawler
npm run crawl:dynamic

# API crawler
npm run crawl:api
```

### Run All Crawlers

```bash
npm run crawl:all
```

### Development Mode (with auto-reload)

```bash
npm run dev
```

### Programmatic Usage

```javascript
import { GovernmentCrawler, NewsCrawler, RSSCrawler } from './src/index.js';

// Initialize crawler
const crawler = new GovernmentCrawler({
  maxConcurrent: 5,
  timeout: 30000,
  retryAttempts: 3
});

// Crawl articles
const articles = await crawler.crawl();

console.log(`Fetched ${articles.length} articles`);
```

## 📚 Crawler Details

### Government Crawler

**File**: `src/crawlers/governmentCrawler.js`

**Features**:
- Crawls official government websites
- Respects robots.txt
- Structured content extraction
- Metadata parsing (date, author, agency)
- PDF document support

**Supported Sites**:
- White House (whitehouse.gov)
- Department of State (state.gov)
- Congress (congress.gov)
- Federal Register (federalregister.gov)
- And more...

**Usage**:
```javascript
import GovernmentCrawler from './src/crawlers/governmentCrawler.js';

const crawler = new GovernmentCrawler();
const articles = await crawler.crawl([
  'https://www.whitehouse.gov/briefing-room/',
  'https://www.state.gov/press-releases/'
]);
```

### News Crawler

**File**: `src/crawlers/newsCrawler.js`

**Features**:
- Multi-source news aggregation
- NewsAPI integration
- Article deduplication
- Category classification
- Image extraction

**Supported Sources**:
- BBC News
- New York Times
- Reuters
- Associated Press
- The Guardian
- And more...

**Usage**:
```javascript
import NewsCrawler from './src/crawlers/newsCrawler.js';

const crawler = new NewsCrawler({
  apiKey: process.env.NEWS_API_KEY,
  sources: ['bbc-news', 'the-new-york-times']
});

const articles = await crawler.fetchLatest();
```

### RSS Feed Crawler

**File**: `src/crawlers/rssCrawler.js`

**Features**:
- RSS/Atom feed parsing
- Incremental updates
- Feed autodiscovery
- OPML import support

**Usage**:
```javascript
import RSSCrawler from './src/crawlers/rssCrawler.js';

const crawler = new RSSCrawler();
const articles = await crawler.parseFeed('https://www.whitehouse.gov/feed/');
```

### Dynamic Content Crawler

**File**: `src/crawlers/dynamicCrawler.js`

**Features**:
- JavaScript rendering
- Infinite scroll handling
- AJAX content loading
- Screenshot capture

**Usage**:
```javascript
import DynamicCrawler from './src/crawlers/dynamicCrawler.js';

const crawler = new DynamicCrawler({ headless: true });
const articles = await crawler.crawlDynamic('https://example.com/articles');
await crawler.close();
```

### API-Based Crawler

**File**: `src/crawlers/apiCrawler.js`

**Features**:
- RESTful API integration
- Rate limiting
- Pagination handling
- Authentication support

**Supported APIs**:
- NewsAPI
- The Guardian API
- NYT API
- Congress.gov API

### Semantic Crawler

**File**: `src/crawlers/semanticCrawler.js`

**Features**:
- NLP-powered content discovery
- Topic modeling
- Entity extraction
- Relevance scoring

**Usage**:
```javascript
import SemanticCrawler from './src/crawlers/semanticCrawler.js';

const crawler = new SemanticCrawler({
  topics: ['climate change', 'foreign policy', 'economy']
});

const articles = await crawler.discoverContent();
```

## 🤖 AI Integration

### Google Generative AI (Gemini)

All crawlers integrate with Google's Gemini for:
- Article summarization
- Content classification
- Entity extraction
- Sentiment analysis

```javascript
import { generateSummary } from './src/utils/aiSummary.js';

const summary = await generateSummary(articleContent, {
  maxLength: 200,
  style: 'concise'
});
```

### OpenAI (GPT-4)

Optional integration for:
- Advanced summarization
- Q&A generation
- Content analysis

```javascript
import { summarizeWithGPT } from './src/utils/openaiHelper.js';

const summary = await summarizeWithGPT(content);
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Structure

```
tests/
├── unit/
│   ├── governmentCrawler.test.js
│   ├── newsCrawler.test.js
│   └── rssCrawler.test.js
├── integration/
│   ├── crawlWorkflow.test.js
│   └── aiIntegration.test.js
└── e2e/
    └── fullPipeline.test.js
```

## 🚀 Deployment

### Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Docker Deployment

```bash
# Build image
docker build -t synthoraai-crawlers .

# Run container
docker run -d --env-file .env synthoraai-crawlers
```

### Scheduled Execution

#### Using Vercel Cron

Add to `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/scheduled/crawl",
      "schedule": "0 6,18 * * *"
    }
  ]
}
```

#### Using Node-Cron

```javascript
import cron from 'node-cron';
import { runAllCrawlers } from './src/index.js';

// Run daily at 6 AM
cron.schedule('0 6 * * *', async () => {
  console.log('Starting scheduled crawl...');
  await runAllCrawlers();
});
```

## 🎯 Best Practices

### 1. Rate Limiting

```javascript
import pLimit from 'p-limit';

const limit = pLimit(5); // Max 5 concurrent requests

const promises = urls.map(url =>
  limit(() => fetchArticle(url))
);

await Promise.all(promises);
```

### 2. Error Handling

```javascript
import pRetry from 'p-retry';

await pRetry(
  () => fetchArticle(url),
  {
    retries: 3,
    onFailedAttempt: error => {
      console.log(`Attempt ${error.attemptNumber} failed. ${error.retriesLeft} retries left.`);
    }
  }
);
```

### 3. Respecting robots.txt

```javascript
import robotsParser from 'robots-parser';

const robots = robotsParser(robotsUrl, robotsTxt);

if (robots.isAllowed(url, 'SynthoraAI-Bot')) {
  await crawl(url);
}
```

### 4. Content Deduplication

```javascript
import crypto from 'crypto';

function generateHash(content) {
  return crypto.createHash('md5').update(content).digest('hex');
}

const hash = generateHash(article.content);
// Check if hash exists in database before saving
```

## 📊 Monitoring & Logging

### Winston Logger Configuration

```javascript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

### Metrics

- Articles crawled per hour
- Error rates
- Response times
- AI API usage
- Storage utilization

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-crawler`)
3. Commit changes (`git commit -m 'Add amazing crawler'`)
4. Push to branch (`git push origin feature/amazing-crawler`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Related Projects

- [SynthoraAI Backend](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/backend)
- [SynthoraAI Frontend](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/frontend)
- [SynthoraAI Newsletter](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/newsletters)
- [SynthoraAI Agentic AI](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/agentic_ai)

## 📞 Contact

- **Project Maintainer**: David Nguyen
- **Email**: hoangson091104@gmail.com
- **Website**: [sonnguyenhoang.com](https://sonnguyenhoang.com)
- **LinkedIn**: [David Nguyen](https://www.linkedin.com/in/hoangsonw/)

---

**SynthoraAI** - Synthesizing the world's news & information through AI 🚀✨

[⬆ Back to Top](#synthoraai---candidate-crawlers-repository)
