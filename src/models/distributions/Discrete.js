/**
 * Discrete Probability Distributions
 * Implements Bernoulli, Binomial, Multinomial, and Poisson distributions
 */

import { validateProbability, validateInteger, validatePositiveInteger, validateProbabilityDistribution } from '../../utils/validation.js';

export class Bernoulli {
  /**
   * Create a Bernoulli distribution
   * @param {number} p - Success probability
   */
  constructor(p) {
    validateProbability(p, 'p');
    this.p = p;
  }

  /**
   * Probability mass function
   * @param {number} k - Value (0 or 1)
   * @returns {number} Probability
   */
  pmf(k) {
    if (k !== 0 && k !== 1) {
      throw new Error('k must be 0 or 1');
    }
    return k === 1 ? this.p : 1 - this.p;
  }

  /**
   * Log probability mass function
   * @param {number} k - Value (0 or 1)
   * @returns {number} Log probability
   */
  logPmf(k) {
    return Math.log(this.pmf(k));
  }

  /**
   * Cumulative distribution function
   * @param {number} k - Value
   * @returns {number} Cumulative probability
   */
  cdf(k) {
    if (k < 0) return 0;
    if (k < 1) return 1 - this.p;
    return 1;
  }

  /**
   * Sample from the distribution
   * @param {number} n - Number of samples
   * @returns {number|number[]} Sample(s)
   */
  sample(n = 1) {
    const samples = [];
    for (let i = 0; i < n; i++) {
      samples.push(Math.random() < this.p ? 1 : 0);
    }
    return n === 1 ? samples[0] : samples;
  }

  /**
   * Calculate mean
   * @returns {number} Mean
   */
  mean() {
    return this.p;
  }

  /**
   * Calculate variance
   * @returns {number} Variance
   */
  var() {
    return this.p * (1 - this.p);
  }
}

export class Binomial {
  /**
   * Create a Binomial distribution
   * @param {number} n - Number of trials
   * @param {number} p - Success probability
   */
  constructor(n, p) {
    validatePositiveInteger(n, 'n');
    validateProbability(p, 'p');

    this.n = n;
    this.p = p;
  }

  /**
   * Probability mass function
   * @param {number} k - Number of successes
   * @returns {number} Probability
   */
  pmf(k) {
    validateInteger(k, 'k');

    if (k < 0 || k > this.n) return 0;

    const binomCoeff = this._binomialCoefficient(this.n, k);
    return binomCoeff * Math.pow(this.p, k) * Math.pow(1 - this.p, this.n - k);
  }

  /**
   * Log probability mass function
   * @param {number} k - Number of successes
   * @returns {number} Log probability
   */
  logPmf(k) {
    validateInteger(k, 'k');

    if (k < 0 || k > this.n) return -Infinity;

    const logBinomCoeff = this._logBinomialCoefficient(this.n, k);
    return logBinomCoeff + k * Math.log(this.p) + (this.n - k) * Math.log(1 - this.p);
  }

  /**
   * Cumulative distribution function
   * @param {number} k - Number of successes
   * @returns {number} Cumulative probability
   */
  cdf(k) {
    validateInteger(k, 'k');

    if (k < 0) return 0;
    if (k >= this.n) return 1;

    let sum = 0;
    for (let i = 0; i <= k; i++) {
      sum += this.pmf(i);
    }
    return sum;
  }

  /**
   * Sample from the distribution
   * @param {number} nSamples - Number of samples
   * @returns {number|number[]} Sample(s)
   */
  sample(nSamples = 1) {
    const samples = [];

    for (let i = 0; i < nSamples; i++) {
      let successes = 0;
      for (let j = 0; j < this.n; j++) {
        if (Math.random() < this.p) {
          successes++;
        }
      }
      samples.push(successes);
    }

    return nSamples === 1 ? samples[0] : samples;
  }

  /**
   * Calculate mean
   * @returns {number} Mean
   */
  mean() {
    return this.n * this.p;
  }

  /**
   * Calculate variance
   * @returns {number} Variance
   */
  var() {
    return this.n * this.p * (1 - this.p);
  }

  /**
   * Binomial coefficient C(n, k)
   * @param {number} n - Total items
   * @param {number} k - Items to choose
   * @returns {number} Binomial coefficient
   */
  _binomialCoefficient(n, k) {
    if (k > n) return 0;
    if (k === 0 || k === n) return 1;

    let result = 1;
    for (let i = 1; i <= k; i++) {
      result *= (n - i + 1) / i;
    }

    return Math.round(result);
  }

  /**
   * Log binomial coefficient
   * @param {number} n - Total items
   * @param {number} k - Items to choose
   * @returns {number} Log binomial coefficient
   */
  _logBinomialCoefficient(n, k) {
    if (k > n) return -Infinity;
    if (k === 0 || k === n) return 0;

    return this._logFactorial(n) - this._logFactorial(k) - this._logFactorial(n - k);
  }

  /**
   * Log factorial using Stirling's approximation
   * @param {number} n - Input
   * @returns {number} Log factorial
   */
  _logFactorial(n) {
    if (n <= 1) return 0;
    if (n === 2) return Math.log(2);

    // Stirling's approximation
    return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n);
  }
}

export class Multinomial {
  /**
   * Create a Multinomial distribution
   * @param {number} n - Number of trials
   * @param {number[]} p - Probability vector
   */
  constructor(n, p) {
    validatePositiveInteger(n, 'n');
    validateProbabilityDistribution(p, 'p');

    this.n = n;
    this.p = p;
    this.k = p.length;
  }

  /**
   * Probability mass function
   * @param {number[]} x - Counts vector
   * @returns {number} Probability
   */
  pmf(x) {
    if (x.length !== this.k) {
      throw new Error('x must have same length as p');
    }

    const sum = x.reduce((acc, val) => acc + val, 0);
    if (sum !== this.n) {
      return 0;
    }

    // Multinomial coefficient
    let coeff = this._factorial(this.n);
    for (let i = 0; i < this.k; i++) {
      coeff /= this._factorial(x[i]);
    }

    // Product of probabilities
    let prob = coeff;
    for (let i = 0; i < this.k; i++) {
      prob *= Math.pow(this.p[i], x[i]);
    }

    return prob;
  }

  /**
   * Log probability mass function
   * @param {number[]} x - Counts vector
   * @returns {number} Log probability
   */
  logPmf(x) {
    if (x.length !== this.k) {
      throw new Error('x must have same length as p');
    }

    const sum = x.reduce((acc, val) => acc + val, 0);
    if (sum !== this.n) {
      return -Infinity;
    }

    // Log multinomial coefficient
    let logCoeff = this._logFactorial(this.n);
    for (let i = 0; i < this.k; i++) {
      logCoeff -= this._logFactorial(x[i]);
    }

    // Sum of log probabilities
    let logProb = logCoeff;
    for (let i = 0; i < this.k; i++) {
      logProb += x[i] * Math.log(this.p[i] + 1e-10);
    }

    return logProb;
  }

  /**
   * Sample from the distribution
   * @param {number} nSamples - Number of samples
   * @returns {number[]|number[][]} Sample(s)
   */
  sample(nSamples = 1) {
    const samples = [];

    for (let s = 0; s < nSamples; s++) {
      const counts = new Array(this.k).fill(0);

      for (let i = 0; i < this.n; i++) {
        const r = Math.random();
        let cumsum = 0;

        for (let j = 0; j < this.k; j++) {
          cumsum += this.p[j];
          if (r < cumsum) {
            counts[j]++;
            break;
          }
        }
      }

      samples.push(counts);
    }

    return nSamples === 1 ? samples[0] : samples;
  }

  /**
   * Calculate mean
   * @returns {number[]} Mean vector
   */
  mean() {
    return this.p.map(pi => this.n * pi);
  }

  /**
   * Calculate covariance matrix
   * @returns {number[][]} Covariance matrix
   */
  covariance() {
    const cov = Array(this.k).fill(0).map(() => Array(this.k).fill(0));

    for (let i = 0; i < this.k; i++) {
      for (let j = 0; j < this.k; j++) {
        if (i === j) {
          cov[i][j] = this.n * this.p[i] * (1 - this.p[i]);
        } else {
          cov[i][j] = -this.n * this.p[i] * this.p[j];
        }
      }
    }

    return cov;
  }

  _factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  }

  _logFactorial(n) {
    if (n <= 1) return 0;
    if (n === 2) return Math.log(2);
    return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n);
  }
}

export class Poisson {
  /**
   * Create a Poisson distribution
   * @param {number} lambda - Rate parameter
   */
  constructor(lambda) {
    if (lambda <= 0) {
      throw new Error('lambda must be positive');
    }
    this.lambda = lambda;
  }

  /**
   * Probability mass function
   * @param {number} k - Number of events
   * @returns {number} Probability
   */
  pmf(k) {
    validateInteger(k, 'k');

    if (k < 0) return 0;

    return (Math.pow(this.lambda, k) * Math.exp(-this.lambda)) / this._factorial(k);
  }

  /**
   * Log probability mass function
   * @param {number} k - Number of events
   * @returns {number} Log probability
   */
  logPmf(k) {
    validateInteger(k, 'k');

    if (k < 0) return -Infinity;

    return k * Math.log(this.lambda) - this.lambda - this._logFactorial(k);
  }

  /**
   * Cumulative distribution function
   * @param {number} k - Number of events
   * @returns {number} Cumulative probability
   */
  cdf(k) {
    validateInteger(k, 'k');

    if (k < 0) return 0;

    let sum = 0;
    for (let i = 0; i <= k; i++) {
      sum += this.pmf(i);
    }
    return sum;
  }

  /**
   * Sample from the distribution
   * @param {number} n - Number of samples
   * @returns {number|number[]} Sample(s)
   */
  sample(n = 1) {
    const samples = [];

    for (let i = 0; i < n; i++) {
      // Knuth's algorithm
      const L = Math.exp(-this.lambda);
      let k = 0;
      let p = 1;

      do {
        k++;
        p *= Math.random();
      } while (p > L);

      samples.push(k - 1);
    }

    return n === 1 ? samples[0] : samples;
  }

  /**
   * Calculate mean
   * @returns {number} Mean
   */
  mean() {
    return this.lambda;
  }

  /**
   * Calculate variance
   * @returns {number} Variance
   */
  var() {
    return this.lambda;
  }

  _factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  }

  _logFactorial(n) {
    if (n <= 1) return 0;
    if (n === 2) return Math.log(2);
    return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n);
  }
}

export default {
  Bernoulli,
  Binomial,
  Multinomial,
  Poisson
};
