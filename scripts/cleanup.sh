#!/bin/bash

# Cleanup Script - Removes old articles and temporary files

set -e

echo "🧹 SynthoraAI - Cleanup Script"
echo "=============================="
echo ""

# Parse arguments
DAYS=${1:-30}

echo "📅 Removing articles older than $DAYS days..."

# Load environment
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Run cleanup via Node.js
node -e "
const { MongoClient } = require('mongodb');
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/synthoraai';

async function cleanup() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('synthoraai');

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - $DAYS);

    const result = await db.collection('articles').deleteMany({
      publishedAt: { \$lt: cutoffDate }
    });

    console.log(\`✅ Deleted \${result.deletedCount} old articles\`);
  } finally {
    await client.close();
  }
}

cleanup().catch(console.error);
"

# Clean log files
echo ""
echo "🗑️  Rotating log files..."
if [ -d "logs" ]; then
    # Archive old logs
    tar -czf "logs/archive-$(date +%Y%m%d).tar.gz" logs/*.log 2>/dev/null || true

    # Remove old logs
    rm -f logs/*.log

    echo "✅ Log files rotated"
fi

echo ""
echo "✅ Cleanup complete!"
