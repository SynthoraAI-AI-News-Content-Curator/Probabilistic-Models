#!/bin/bash

# SynthoraAI Crawlers - Installation Script
# This script sets up the development environment

set -e

echo "🚀 SynthoraAI Crawlers - Installation Script"
echo "============================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check Node.js version
echo "📦 Checking Node.js version..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version 18+ required (found: $(node -v))${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js $(node -v) detected${NC}"

# Check npm
echo "📦 Checking npm..."
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm $(npm -v) detected${NC}"

# Install dependencies
echo ""
echo "📥 Installing dependencies..."
npm install

# Create logs directory
echo ""
echo "📁 Creating logs directory..."
mkdir -p logs
touch logs/.gitkeep

# Setup environment file
echo ""
if [ ! -f .env ]; then
    echo "⚙️  Creating .env file from .env.example..."
    cp .env.example .env
    echo -e "${YELLOW}⚠️  Please edit .env with your API keys${NC}"
else
    echo -e "${YELLOW}⚠️  .env file already exists, skipping...${NC}"
fi

# Create necessary directories
echo ""
echo "📁 Creating required directories..."
mkdir -p src/crawlers
mkdir -p src/utils
mkdir -p tests/unit
mkdir -p tests/integration

echo ""
echo -e "${GREEN}✅ Installation complete!${NC}"
echo ""
echo "📋 Next steps:"
echo "  1. Edit .env with your API keys"
echo "  2. Run 'npm run dev' to start development server"
echo "  3. Run 'npm test' to verify installation"
echo ""
echo "For more information, see README.md"
