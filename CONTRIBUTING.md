# Contributing to SynthoraAI Candidate Crawlers

Thank you for your interest in contributing to SynthoraAI! This document provides guidelines for contributing to the crawler repository.

## Table of Contents

- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Adding New Crawlers](#adding-new-crawlers)
- [Testing](#testing)
- [Submitting Changes](#submitting-changes)
- [Code of Conduct](#code-of-conduct)

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB 6+
- Git
- npm or yarn

### Setup

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/Probabilistic-Models.git
   cd Probabilistic-Models
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Copy environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

5. Run tests to ensure everything works:
   ```bash
   npm test
   ```

## Development Workflow

### Branch Naming Convention

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation updates
- `refactor/description` - Code refactoring
- `test/description` - Test additions/updates

### Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(crawler): add support for Reuters RSS feed
fix(ai): handle rate limit errors gracefully
docs(readme): update installation instructions
```

## Coding Standards

### JavaScript Style Guide

- Use ES6+ features
- 2 spaces for indentation
- Use single quotes for strings
- Always use semicolons
- Maximum line length: 100 characters
- Use meaningful variable names

### Code Formatting

We use Prettier for code formatting:

```bash
npm run format
```

### Linting

We use ESLint for code linting:

```bash
npm run lint
```

### File Organization

```
src/
├── crawlers/           # Crawler implementations
│   ├── baseCrawler.js  # Base class
│   └── ...Crawler.js   # Specific crawlers
├── utils/              # Utility functions
│   ├── logger.js
│   ├── database.js
│   ├── aiSummary.js
│   └── backendClient.js
└── index.js            # Main orchestrator
```

## Adding New Crawlers

### 1. Create Crawler Class

Create a new file in `src/crawlers/`:

```javascript
// src/crawlers/yourCrawler.js
import { BaseCrawler } from './baseCrawler.js';
import { logger } from '../utils/logger.js';

class YourCrawler extends BaseCrawler {
  constructor(options = {}) {
    super(options);
    // Your initialization
  }

  async crawl() {
    logger.info('Starting Your Crawler');

    try {
      // Implement crawling logic
      const articles = await this.fetchArticles();

      logger.info(`✅ Your Crawler completed: ${articles.length} articles`);
      return articles;
    } catch (error) {
      logger.error('Your Crawler error:', error);
      return [];
    }
  }

  async fetchArticles() {
    // Implement article fetching
  }
}

export default YourCrawler;
```

### 2. Register Crawler

Add to `src/index.js`:

```javascript
import YourCrawler from './crawlers/yourCrawler.js';

class CrawlerOrchestrator {
  constructor() {
    this.crawlers = {
      // ... existing crawlers
      your: new YourCrawler()
    };
  }
}
```

### 3. Add Tests

Create `tests/unit/yourCrawler.test.js`:

```javascript
import YourCrawler from '../../src/crawlers/yourCrawler.js';

describe('YourCrawler', () => {
  let crawler;

  beforeEach(() => {
    crawler = new YourCrawler();
  });

  test('should crawl articles', async () => {
    const articles = await crawler.crawl();
    expect(articles).toBeInstanceOf(Array);
  });

  test('should validate article structure', async () => {
    const articles = await crawler.crawl();
    articles.forEach(article => {
      expect(article).toHaveProperty('title');
      expect(article).toHaveProperty('url');
      expect(article).toHaveProperty('content');
    });
  });
});
```

### 4. Update Documentation

- Add crawler description to README.md
- Document configuration options
- Provide usage examples

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Test Coverage

We aim for >80% code coverage. Check coverage after adding new code:

```bash
npm run test:coverage
open coverage/lcov-report/index.html
```

### Writing Tests

**Unit Tests:**
- Test individual methods
- Mock external dependencies
- Test edge cases

**Integration Tests:**
- Test interactions between components
- Use real database (test instance)
- Test full workflows

**Example:**

```javascript
import { jest } from '@jest/globals';
import GovernmentCrawler from '../../src/crawlers/governmentCrawler.js';

jest.mock('axios');

describe('GovernmentCrawler', () => {
  test('should handle network errors gracefully', async () => {
    const crawler = new GovernmentCrawler();
    axios.get.mockRejectedValue(new Error('Network error'));

    const articles = await crawler.crawl();
    expect(articles).toEqual([]);
  });
});
```

## Submitting Changes

### Pull Request Process

1. **Update your fork:**
   ```bash
   git checkout main
   git pull upstream main
   ```

2. **Create a feature branch:**
   ```bash
   git checkout -b feature/your-feature
   ```

3. **Make your changes:**
   - Write code
   - Add tests
   - Update documentation

4. **Commit your changes:**
   ```bash
   git add .
   git commit -m "feat: add your feature"
   ```

5. **Push to your fork:**
   ```bash
   git push origin feature/your-feature
   ```

6. **Create Pull Request:**
   - Go to GitHub
   - Click "New Pull Request"
   - Fill out the template
   - Request review

### Pull Request Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Code refactoring

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] All tests passing

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No new warnings generated

## Related Issues
Fixes #(issue number)
```

### Code Review Process

1. **Automated Checks:**
   - CI/CD pipeline runs
   - Tests must pass
   - Linting must pass
   - Coverage must not decrease

2. **Manual Review:**
   - At least one approving review required
   - Address all review comments
   - Keep PRs focused and small

3. **Merge:**
   - Squash and merge preferred
   - Delete feature branch after merge

## Code of Conduct

### Our Pledge

We pledge to make participation in our project a harassment-free experience for everyone.

### Our Standards

**Positive behavior:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community

**Unacceptable behavior:**
- Trolling, insulting/derogatory comments
- Public or private harassment
- Publishing others' private information
- Other conduct which could reasonably be considered inappropriate

### Enforcement

Instances of abusive behavior may be reported to the project team at hoangson091104@gmail.com.

## Questions?

- **Email:** hoangson091104@gmail.com
- **GitHub Issues:** [Create an issue](https://github.com/SynthoraAI/Probabilistic-Models/issues)
- **Discussions:** [GitHub Discussions](https://github.com/SynthoraAI/Probabilistic-Models/discussions)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to SynthoraAI! 🚀✨
