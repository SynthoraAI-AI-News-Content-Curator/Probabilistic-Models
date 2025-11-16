#!/bin/bash

# MongoDB Setup Script for SynthoraAI

set -e

echo "🗄️  SynthoraAI - MongoDB Setup Script"
echo "======================================"
echo ""

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "❌ .env file not found!"
    exit 1
fi

# Check if MongoDB URI is set
if [ -z "$MONGODB_URI" ]; then
    echo "❌ MONGODB_URI not set in .env file"
    exit 1
fi

echo "📊 Creating MongoDB indexes..."

# Create indexes using mongosh
mongosh "$MONGODB_URI" --quiet <<EOF
use synthoraai;

// Create indexes for articles collection
db.articles.createIndex({ "url": 1 }, { unique: true });
db.articles.createIndex({ "contentHash": 1 }, { unique: true });
db.articles.createIndex({ "source": 1, "publishedAt": -1 });
db.articles.createIndex({ "sourceType": 1 });
db.articles.createIndex({ "publishedAt": -1 });
db.articles.createIndex({ "topics": 1 });
db.articles.createIndex({ "title": "text", "content": "text" });

print("✅ Indexes created successfully!");

// Show indexes
print("\n📋 Current indexes:");
db.articles.getIndexes().forEach(function(idx) {
    print("  - " + idx.name);
});

EOF

echo ""
echo "✅ MongoDB setup complete!"
