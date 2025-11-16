/**
 * AI Summarization using Google Generative AI (Gemini) and OpenAI
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from './logger.js';

// API keys with fallback support
const apiKeys = [
  process.env.GOOGLE_AI_API_KEY,
  process.env.GOOGLE_AI_API_KEY1,
  process.env.GOOGLE_AI_API_KEY2,
  process.env.GOOGLE_AI_API_KEY3
].filter(Boolean);

let currentKeyIndex = 0;

// AI instructions
const AI_INSTRUCTIONS = process.env.AI_INSTRUCTIONS ||
  'Summarize the following article concisely and naturally, focusing on key facts, implications, and relevance for government officials and the public. Keep the summary between 150-200 words.';

/**
 * Get current API key (with rotation)
 */
function getCurrentApiKey() {
  if (apiKeys.length === 0) {
    throw new Error('No Google AI API keys configured');
  }

  const key = apiKeys[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
  return key;
}

/**
 * Generate summary using Google Generative AI (Gemini)
 */
async function generateSummary(content, options = {}) {
  const maxRetries = options.maxRetries || 3;
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const apiKey = getCurrentApiKey();
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: options.model || process.env.AI_MODEL || 'gemini-pro'
      });

      // Truncate content if too long (Gemini has token limits)
      const truncatedContent = content.length > 10000
        ? content.substring(0, 10000) + '...'
        : content;

      const prompt = `${AI_INSTRUCTIONS}\n\nArticle:\n${truncatedContent}`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const summary = response.text().trim();

      logger.info('✅ AI summary generated successfully');
      return summary;
    } catch (error) {
      lastError = error;
      logger.warn(`AI summary attempt ${attempt + 1} failed:`, error.message);

      // If rate limited, wait before retrying
      if (error.message.includes('429') || error.message.includes('quota')) {
        await sleep(2000 * (attempt + 1));
      }
    }
  }

  // All retries failed
  logger.error('❌ All AI summary attempts failed:', lastError.message);
  throw lastError;
}

/**
 * Generate summary with OpenAI (fallback)
 */
async function summarizeWithGPT(content, options = {}) {
  try {
    const { Configuration, OpenAIApi } = await import('openai');

    const configuration = new Configuration({
      apiKey: process.env.OPENAI_API_KEY
    });
    const openai = new OpenAIApi(configuration);

    const response = await openai.createChatCompletion({
      model: options.model || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: AI_INSTRUCTIONS
        },
        {
          role: 'user',
          content: `Summarize this article:\n\n${content.substring(0, 8000)}`
        }
      ],
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 500
    });

    const summary = response.data.choices[0].message.content.trim();
    logger.info('✅ OpenAI summary generated successfully');
    return summary;
  } catch (error) {
    logger.error('❌ OpenAI summary failed:', error.message);
    throw error;
  }
}

/**
 * Batch summarization
 */
async function batchSummarize(articles, options = {}) {
  logger.info(`Starting batch summarization for ${articles.length} articles`);

  const results = [];
  const limit = options.concurrency || 5;

  for (let i = 0; i < articles.length; i += limit) {
    const batch = articles.slice(i, i + limit);

    const summaries = await Promise.allSettled(
      batch.map(article => generateSummary(article.content))
    );

    summaries.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        results.push({
          ...batch[index],
          summary: result.value
        });
      } else {
        logger.error(`Failed to summarize article ${i + index}:`, result.reason);
        results.push({
          ...batch[index],
          summary: batch[index].content.substring(0, 200) + '...'
        });
      }
    });

    // Rate limiting between batches
    if (i + limit < articles.length) {
      await sleep(1000);
    }
  }

  logger.info(`✅ Batch summarization completed: ${results.length} summaries`);
  return results;
}

/**
 * Generate article analysis (sentiment, topics, etc.)
 */
async function analyzeArticle(content) {
  try {
    const apiKey = getCurrentApiKey();
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const prompt = `Analyze this article and provide:
1. Main topics (comma-separated)
2. Sentiment (positive/negative/neutral)
3. Key entities (people, organizations, places)
4. Relevance score for government officials (0-10)

Article:
${content.substring(0, 5000)}

Format your response as JSON.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return null;
  } catch (error) {
    logger.error('Article analysis failed:', error.message);
    return null;
  }
}

/**
 * Sleep utility
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export {
  generateSummary,
  summarizeWithGPT,
  batchSummarize,
  analyzeArticle
};
