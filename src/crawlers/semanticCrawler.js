/**
 * Semantic Crawler - Intelligent content discovery using NLP
 * Uses topic modeling, entity extraction, and relevance scoring
 */

import natural from 'natural';
import compromise from 'compromise';
import { logger } from '../utils/logger.js';
import { BaseCrawler } from './baseCrawler.js';
import GovernmentCrawler from './governmentCrawler.js';
import NewsCrawler from './newsCrawler.js';

class SemanticCrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    this.topics = options.topics || this.getDefaultTopics();
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
  }

  /**
   * Get default topics of interest
   */
  getDefaultTopics() {
    return [
      'government policy',
      'legislation',
      'public health',
      'climate change',
      'economy',
      'foreign policy',
      'national security',
      'infrastructure',
      'education reform',
      'healthcare'
    ];
  }

  /**
   * Crawl with semantic filtering
   */
  async crawl() {
    logger.info('🧠 Starting semantic crawler');

    // First, collect articles from other crawlers
    const govCrawler = new GovernmentCrawler();
    const newsCrawler = new NewsCrawler();

    const [govArticles, newsArticles] = await Promise.all([
      govCrawler.crawl(),
      newsCrawler.crawl()
    ]);

    const allArticles = [...govArticles, ...newsArticles];
    logger.info(`Processing ${allArticles.length} articles with semantic analysis`);

    // Analyze and score articles
    const scoredArticles = allArticles.map(article => {
      const score = this.scoreRelevance(article);
      return { ...article, relevanceScore: score };
    });

    // Filter and sort by relevance
    const relevantArticles = scoredArticles
      .filter(article => article.relevanceScore > 0.3)
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 50);

    // Enrich with semantic data
    const enrichedArticles = relevantArticles.map(article => this.enrichArticle(article));

    logger.info(`✅ Semantic crawler completed: ${enrichedArticles.length} relevant articles`);
    return enrichedArticles;
  }

  /**
   * Score article relevance based on topics
   */
  scoreRelevance(article) {
    const text = `${article.title} ${article.content}`.toLowerCase();
    let score = 0;

    // Topic matching
    for (const topic of this.topics) {
      if (text.includes(topic.toLowerCase())) {
        score += 0.3;
      }
    }

    // Entity extraction
    const entities = this.extractEntities(article.content);
    if (entities.length > 0) {
      score += Math.min(entities.length * 0.1, 0.5);
    }

    // Recency boost
    const daysSincePublished = (new Date() - new Date(article.publishedAt)) / (1000 * 60 * 60 * 24);
    if (daysSincePublished < 1) {
      score += 0.3;
    } else if (daysSincePublished < 7) {
      score += 0.2;
    }

    // Government source boost
    if (article.sourceType === 'government') {
      score += 0.2;
    }

    return Math.min(score, 1.0);
  }

  /**
   * Extract named entities from text
   */
  extractEntities(text) {
    const doc = compromise(text);

    const entities = {
      people: doc.people().out('array'),
      places: doc.places().out('array'),
      organizations: doc.organizations().out('array'),
      dates: doc.dates().out('array')
    };

    return entities;
  }

  /**
   * Enrich article with semantic data
   */
  enrichArticle(article) {
    const entities = this.extractEntities(article.content);
    const keywords = this.extractKeywords(article.content);
    const sentiment = this.analyzeSentiment(article.content);

    return {
      ...article,
      entities: entities,
      keywords: keywords,
      sentiment: sentiment
    };
  }

  /**
   * Extract keywords using TF-IDF
   */
  extractKeywords(text, topN = 10) {
    this.tfidf.addDocument(text);

    const keywords = [];
    this.tfidf.listTerms(0).slice(0, topN).forEach(item => {
      keywords.push(item.term);
    });

    return keywords;
  }

  /**
   * Analyze sentiment of text
   */
  analyzeSentiment(text) {
    const analyzer = new natural.SentimentAnalyzer('English', natural.PorterStemmer, 'afinn');
    const tokens = this.tokenizer.tokenize(text.toLowerCase());
    const score = analyzer.getSentiment(tokens);

    let sentiment = 'neutral';
    if (score > 0.1) sentiment = 'positive';
    if (score < -0.1) sentiment = 'negative';

    return {
      score: score,
      label: sentiment
    };
  }

  /**
   * Classify article into categories
   */
  classifyArticle(article) {
    const classifier = new natural.BayesClassifier();

    // Training data (simplified)
    const trainingData = [
      { text: 'government legislation policy law', category: 'politics' },
      { text: 'economy market finance trade', category: 'economy' },
      { text: 'health medical disease vaccine', category: 'health' },
      { text: 'climate environment energy', category: 'environment' },
      { text: 'military defense security', category: 'defense' }
    ];

    trainingData.forEach(item => {
      classifier.addDocument(item.text, item.category);
    });

    classifier.train();

    const category = classifier.classify(article.content.toLowerCase());
    return category;
  }

  /**
   * Find similar articles using cosine similarity
   */
  findSimilar(targetArticle, articles, topN = 5) {
    const targetVector = this.textToVector(targetArticle.content);

    const similarities = articles.map(article => {
      const vector = this.textToVector(article.content);
      const similarity = this.cosineSimilarity(targetVector, vector);
      return { article, similarity };
    });

    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topN)
      .map(item => item.article);
  }

  /**
   * Convert text to TF-IDF vector
   */
  textToVector(text) {
    const tokens = this.tokenizer.tokenize(text.toLowerCase());
    const vector = {};

    tokens.forEach(token => {
      vector[token] = (vector[token] || 0) + 1;
    });

    return vector;
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  cosineSimilarity(vec1, vec2) {
    const keys = new Set([...Object.keys(vec1), ...Object.keys(vec2)]);

    let dotProduct = 0;
    let mag1 = 0;
    let mag2 = 0;

    keys.forEach(key => {
      const val1 = vec1[key] || 0;
      const val2 = vec2[key] || 0;

      dotProduct += val1 * val2;
      mag1 += val1 * val1;
      mag2 += val2 * val2;
    });

    return dotProduct / (Math.sqrt(mag1) * Math.sqrt(mag2));
  }
}

export default SemanticCrawler;
