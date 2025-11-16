# Deployment Guide - SynthoraAI Crawlers

This guide covers deploying the SynthoraAI crawlers to various platforms and environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Deployment Options](#deployment-options)
  - [Vercel (Recommended)](#vercel-recommended)
  - [Docker](#docker)
  - [AWS Lambda](#aws-lambda)
  - [Google Cloud Functions](#google-cloud-functions)
  - [Azure Functions](#azure-functions)
  - [Traditional VPS](#traditional-vps)
- [Scheduled Execution](#scheduled-execution)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)

## Prerequisites

- Node.js 18+
- MongoDB instance (MongoDB Atlas recommended)
- API keys (Google AI, NewsAPI, etc.)
- Deployment platform account

## Environment Variables

All deployment methods require these environment variables:

```bash
# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/synthoraai

# AI API Keys
GOOGLE_AI_API_KEY=your_key
GOOGLE_AI_API_KEY1=backup_key_1
GOOGLE_AI_API_KEY2=backup_key_2

# News API Keys
NEWS_API_KEY=your_newsapi_key
GUARDIAN_API_KEY=your_guardian_key
NYT_API_KEY=your_nyt_key

# Backend Configuration
AICC_API_URL=https://ai-content-curator-backend.vercel.app

# Crawler Configuration
MAX_CONCURRENT_REQUESTS=5
REQUEST_TIMEOUT=30000
RETRY_ATTEMPTS=3
```

## Deployment Options

### Vercel (Recommended)

**Why Vercel?**
- Serverless architecture
- Built-in cron jobs
- Automatic scaling
- Zero configuration
- Free tier available

**Steps:**

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel:**
   ```bash
   vercel login
   ```

3. **Configure vercel.json:**
   Already included in the repository.

4. **Set environment variables:**
   ```bash
   vercel env add MONGODB_URI
   vercel env add GOOGLE_AI_API_KEY
   vercel env add NEWS_API_KEY
   # ... add all required variables
   ```

5. **Deploy:**
   ```bash
   vercel --prod
   ```

6. **Verify deployment:**
   Visit the provided URL and check `/api/crawl` endpoint.

**Cron Jobs on Vercel:**

The `vercel.json` file configures scheduled execution:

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

This runs the crawler twice daily at 6 AM and 6 PM UTC.

### Docker

**Why Docker?**
- Consistent environment
- Easy local development
- Portable deployment
- Container orchestration support

**Option 1: Docker Standalone**

1. **Build image:**
   ```bash
   docker build -t synthoraai-crawlers:latest .
   ```

2. **Run container:**
   ```bash
   docker run -d \
     --name synthoraai-crawler \
     --env-file .env \
     -p 3000:3000 \
     synthoraai-crawlers:latest
   ```

3. **View logs:**
   ```bash
   docker logs -f synthoraai-crawler
   ```

**Option 2: Docker Compose**

1. **Start all services:**
   ```bash
   docker-compose up -d
   ```

   This starts:
   - MongoDB
   - Redis (cache)
   - Crawler
   - Scheduler

2. **View logs:**
   ```bash
   docker-compose logs -f crawler
   ```

3. **Stop services:**
   ```bash
   docker-compose down
   ```

**Docker Hub Deployment:**

1. **Tag image:**
   ```bash
   docker tag synthoraai-crawlers:latest yourusername/synthoraai-crawlers:latest
   ```

2. **Push to Docker Hub:**
   ```bash
   docker push yourusername/synthoraai-crawlers:latest
   ```

3. **Pull and run on any server:**
   ```bash
   docker pull yourusername/synthoraai-crawlers:latest
   docker run -d --env-file .env -p 3000:3000 yourusername/synthoraai-crawlers:latest
   ```

### AWS Lambda

**Architecture:**
```
CloudWatch Events → Lambda Function → MongoDB Atlas
                        ↓
                   S3 (logs)
```

**Steps:**

1. **Install Serverless Framework:**
   ```bash
   npm i -g serverless
   ```

2. **Create serverless.yml:**
   ```yaml
   service: synthoraai-crawlers

   provider:
     name: aws
     runtime: nodejs18.x
     region: us-east-1
     environment:
       MONGODB_URI: ${env:MONGODB_URI}
       GOOGLE_AI_API_KEY: ${env:GOOGLE_AI_API_KEY}
       NEWS_API_KEY: ${env:NEWS_API_KEY}

   functions:
     crawl:
       handler: src/lambda.handler
       timeout: 900
       memorySize: 3008
       events:
         - schedule: cron(0 6,18 * * ? *)
   ```

3. **Create Lambda handler (src/lambda.js):**
   ```javascript
   import { CrawlerOrchestrator } from './index.js';

   export const handler = async (event) => {
     const orchestrator = new CrawlerOrchestrator();
     const articles = await orchestrator.runAll();

     return {
       statusCode: 200,
       body: JSON.stringify({
         message: 'Crawl completed',
         articleCount: articles.length
       })
     };
   };
   ```

4. **Deploy:**
   ```bash
   serverless deploy
   ```

5. **Invoke manually:**
   ```bash
   serverless invoke -f crawl
   ```

### Google Cloud Functions

**Steps:**

1. **Install gcloud CLI:**
   ```bash
   curl https://sdk.cloud.google.com | bash
   gcloud init
   ```

2. **Create function.js:**
   ```javascript
   import { CrawlerOrchestrator } from './src/index.js';

   export const crawl = async (req, res) => {
     const orchestrator = new CrawlerOrchestrator();
     const articles = await orchestrator.runAll();

     res.status(200).json({
       message: 'Crawl completed',
       articleCount: articles.length
     });
   };
   ```

3. **Deploy:**
   ```bash
   gcloud functions deploy crawl \
     --runtime nodejs18 \
     --trigger-http \
     --allow-unauthenticated \
     --set-env-vars MONGODB_URI=$MONGODB_URI,GOOGLE_AI_API_KEY=$GOOGLE_AI_API_KEY
   ```

4. **Set up Cloud Scheduler:**
   ```bash
   gcloud scheduler jobs create http crawl-job \
     --schedule="0 6,18 * * *" \
     --uri="https://REGION-PROJECT_ID.cloudfunctions.net/crawl" \
     --http-method=GET
   ```

### Azure Functions

**Steps:**

1. **Install Azure Functions Core Tools:**
   ```bash
   npm i -g azure-functions-core-tools@4
   ```

2. **Create function:**
   ```bash
   func init --worker-runtime node
   func new --template "Timer trigger" --name CrawlFunction
   ```

3. **Configure function.json:**
   ```json
   {
     "bindings": [
       {
         "name": "myTimer",
         "type": "timerTrigger",
         "direction": "in",
         "schedule": "0 0 6,18 * * *"
       }
     ]
   }
   ```

4. **Deploy:**
   ```bash
   func azure functionapp publish <APP_NAME>
   ```

### Traditional VPS

**For DigitalOcean, Linode, AWS EC2, etc.**

**Steps:**

1. **SSH into server:**
   ```bash
   ssh user@your-server-ip
   ```

2. **Install Node.js:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **Clone repository:**
   ```bash
   git clone https://github.com/SynthoraAI/Probabilistic-Models.git
   cd Probabilistic-Models
   ```

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Configure environment:**
   ```bash
   cp .env.example .env
   nano .env  # Edit with your values
   ```

6. **Install PM2 for process management:**
   ```bash
   npm i -g pm2
   ```

7. **Start application:**
   ```bash
   pm2 start src/index.js --name synthoraai-crawler
   pm2 save
   pm2 startup  # Follow instructions
   ```

8. **Set up cron job:**
   ```bash
   crontab -e
   ```

   Add:
   ```
   0 6,18 * * * cd /path/to/Probabilistic-Models && node src/index.js >> logs/cron.log 2>&1
   ```

## Scheduled Execution

### Cron Schedule Format

```
*    *    *    *    *
┬    ┬    ┬    ┬    ┬
│    │    │    │    │
│    │    │    │    └─── Day of week (0-7) (Sunday=0 or 7)
│    │    │    └──────── Month (1-12)
│    │    └───────────── Day of month (1-31)
│    └────────────────── Hour (0-23)
└─────────────────────── Minute (0-59)
```

**Examples:**
- `0 6 * * *` - Daily at 6 AM
- `0 6,18 * * *` - Daily at 6 AM and 6 PM
- `*/30 * * * *` - Every 30 minutes
- `0 */4 * * *` - Every 4 hours

### Platform-Specific Cron

**Vercel:**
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

**AWS CloudWatch:**
```yaml
events:
  - schedule: cron(0 6,18 * * ? *)
```

**Google Cloud Scheduler:**
```bash
--schedule="0 6,18 * * *"
```

## Monitoring

### Logging

**Winston Logger:**
All logs are written to:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

**View logs:**
```bash
tail -f logs/combined.log
```

### Metrics

**Key metrics to monitor:**
- Crawl success/failure rate
- Articles fetched per run
- API response times
- Error rates by type
- Database performance

### Alerting

**Set up alerts for:**
- Crawler failures
- High error rates (>50%)
- No articles fetched
- API quota exceeded
- Database connection issues

**Tools:**
- Sentry for error tracking
- DataDog for metrics
- PagerDuty for alerts
- UptimeRobot for uptime monitoring

## Troubleshooting

### Common Issues

**1. MongoDB Connection Errors**

```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution:**
- Check MONGODB_URI in .env
- Ensure MongoDB is running
- Whitelist IP in MongoDB Atlas
- Check network/firewall settings

**2. API Rate Limits**

```
Error: 429 Too Many Requests
```

**Solution:**
- Add more API keys (GOOGLE_AI_API_KEY1, KEY2, etc.)
- Reduce MAX_CONCURRENT_REQUESTS
- Increase RATE_LIMIT_DELAY

**3. Puppeteer Issues**

```
Error: Failed to launch chrome!
```

**Solution:**
```bash
# Install dependencies
sudo apt-get install -y chromium-browser
```

**4. Memory Issues**

```
FATAL ERROR: CALL_AND_RETRY_LAST Allocation failed
```

**Solution:**
- Increase memory limit in vercel.json or Dockerfile
- Reduce concurrent requests
- Process articles in smaller batches

### Debug Mode

Enable debug logging:

```bash
LOG_LEVEL=debug npm run crawl:all
```

## Security Checklist

- [ ] Environment variables not committed to git
- [ ] API keys rotated regularly
- [ ] HTTPS enabled for all endpoints
- [ ] Database uses authentication
- [ ] Rate limiting configured
- [ ] Error messages don't expose sensitive data
- [ ] Dependencies regularly updated
- [ ] Security scanning enabled (Snyk, npm audit)

## Performance Optimization

**Best Practices:**
1. Use connection pooling for MongoDB
2. Implement caching (Redis)
3. Batch AI summarization requests
4. Use CDN for static assets
5. Enable gzip compression
6. Monitor and optimize slow queries

## Support

For deployment issues:
- Email: hoangson091104@gmail.com
- GitHub Issues: [Create Issue](https://github.com/SynthoraAI/Probabilistic-Models/issues)

---

**Last Updated:** 2025-01-16
