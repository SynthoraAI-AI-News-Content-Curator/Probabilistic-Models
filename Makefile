.PHONY: help install dev build test lint format clean docker-build docker-run deploy

# Colors for output
GREEN := \033[0;32m
YELLOW := \033[0;33m
NC := \033[0m # No Color

help: ## Show this help message
	@echo '${GREEN}SynthoraAI Crawlers - Available Commands${NC}'
	@echo ''
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  ${YELLOW}%-15s${NC} %s\n", $$1, $$2}'
	@echo ''

install: ## Install dependencies
	@echo '${GREEN}Installing dependencies...${NC}'
	npm install

dev: ## Start development server
	@echo '${GREEN}Starting development server...${NC}'
	npm run dev

build: ## Build for production
	@echo '${GREEN}Building for production...${NC}'
	npm run build

test: ## Run tests
	@echo '${GREEN}Running tests...${NC}'
	npm test

test-watch: ## Run tests in watch mode
	@echo '${GREEN}Running tests in watch mode...${NC}'
	npm run test:watch

test-coverage: ## Run tests with coverage
	@echo '${GREEN}Running tests with coverage...${NC}'
	npm run test:coverage

lint: ## Run linter
	@echo '${GREEN}Running linter...${NC}'
	npm run lint

format: ## Format code
	@echo '${GREEN}Formatting code...${NC}'
	npm run format

crawl-all: ## Run all crawlers
	@echo '${GREEN}Running all crawlers...${NC}'
	npm run crawl:all

crawl-government: ## Run government crawler
	@echo '${GREEN}Running government crawler...${NC}'
	npm run crawl:government

crawl-news: ## Run news crawler
	@echo '${GREEN}Running news crawler...${NC}'
	npm run crawl:news

crawl-rss: ## Run RSS crawler
	@echo '${GREEN}Running RSS crawler...${NC}'
	npm run crawl:rss

clean: ## Clean build artifacts and dependencies
	@echo '${GREEN}Cleaning...${NC}'
	rm -rf node_modules coverage logs/*.log

docker-build: ## Build Docker image
	@echo '${GREEN}Building Docker image...${NC}'
	docker build -t synthoraai-crawlers:latest .

docker-run: ## Run Docker container
	@echo '${GREEN}Running Docker container...${NC}'
	docker run --env-file .env -p 3000:3000 synthoraai-crawlers:latest

docker-compose-up: ## Start services with Docker Compose
	@echo '${GREEN}Starting services with Docker Compose...${NC}'
	docker-compose up -d

docker-compose-down: ## Stop services with Docker Compose
	@echo '${GREEN}Stopping services...${NC}'
	docker-compose down

docker-compose-logs: ## View Docker Compose logs
	@echo '${GREEN}Viewing logs...${NC}'
	docker-compose logs -f

deploy-vercel: ## Deploy to Vercel
	@echo '${GREEN}Deploying to Vercel...${NC}'
	vercel --prod

setup: install ## Setup project (install deps and create .env)
	@if [ ! -f .env ]; then \
		echo '${YELLOW}Creating .env file from .env.example...${NC}'; \
		cp .env.example .env; \
		echo '${YELLOW}Please edit .env with your API keys${NC}'; \
	fi

logs: ## Show application logs
	@echo '${GREEN}Showing logs...${NC}'
	tail -f logs/combined.log

logs-error: ## Show error logs
	@echo '${GREEN}Showing error logs...${NC}'
	tail -f logs/error.log

check: lint test ## Run linter and tests
	@echo '${GREEN}All checks passed!${NC}'

ci: install lint test ## Run CI checks
	@echo '${GREEN}CI checks completed!${NC}'

.DEFAULT_GOAL := help
