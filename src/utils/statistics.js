/**
 * Statistics utility module
 * Provides statistical functions for probabilistic models
 */

import * as ss from 'simple-statistics';
import jStat from 'jstat';

/**
 * Calculate mean of an array
 * @param {number[]} data - Array of numbers
 * @returns {number} Mean value
 */
export function mean(data) {
  return ss.mean(data);
}

/**
 * Calculate variance of an array
 * @param {number[]} data - Array of numbers
 * @returns {number} Variance value
 */
export function variance(data) {
  return ss.variance(data);
}

/**
 * Calculate standard deviation of an array
 * @param {number[]} data - Array of numbers
 * @returns {number} Standard deviation
 */
export function standardDeviation(data) {
  return ss.standardDeviation(data);
}

/**
 * Calculate median of an array
 * @param {number[]} data - Array of numbers
 * @returns {number} Median value
 */
export function median(data) {
  return ss.median(data);
}

/**
 * Calculate mode of an array
 * @param {number[]} data - Array of numbers
 * @returns {number} Mode value
 */
export function mode(data) {
  return ss.mode(data);
}

/**
 * Calculate covariance between two arrays
 * @param {number[]} x - First array
 * @param {number[]} y - Second array
 * @returns {number} Covariance value
 */
export function covariance(x, y) {
  return ss.sampleCovariance(x, y);
}

/**
 * Calculate correlation between two arrays
 * @param {number[]} x - First array
 * @param {number[]} y - Second array
 * @returns {number} Correlation coefficient
 */
export function correlation(x, y) {
  return ss.sampleCorrelation(x, y);
}

/**
 * Calculate covariance matrix from multivariate data
 * @param {number[][]} data - Array of observations (rows are observations, cols are variables)
 * @returns {number[][]} Covariance matrix
 */
export function covarianceMatrix(data) {
  const n = data.length;
  const p = data[0].length;

  // Calculate means
  const means = new Array(p).fill(0);
  for (let j = 0; j < p; j++) {
    for (let i = 0; i < n; i++) {
      means[j] += data[i][j];
    }
    means[j] /= n;
  }

  // Calculate covariance matrix
  const cov = Array(p).fill(0).map(() => Array(p).fill(0));
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += (data[k][i] - means[i]) * (data[k][j] - means[j]);
      }
      cov[i][j] = sum / (n - 1);
    }
  }

  return cov;
}

/**
 * Normal (Gaussian) probability density function
 * @param {number} x - Value to evaluate
 * @param {number} mu - Mean
 * @param {number} sigma - Standard deviation
 * @returns {number} Probability density
 */
export function normalPDF(x, mu = 0, sigma = 1) {
  return jStat.normal.pdf(x, mu, sigma);
}

/**
 * Normal cumulative distribution function
 * @param {number} x - Value to evaluate
 * @param {number} mu - Mean
 * @param {number} sigma - Standard deviation
 * @returns {number} Cumulative probability
 */
export function normalCDF(x, mu = 0, sigma = 1) {
  return jStat.normal.cdf(x, mu, sigma);
}

/**
 * Multivariate normal probability density function
 * @param {number[]} x - Point to evaluate
 * @param {number[]} mu - Mean vector
 * @param {number[][]} sigma - Covariance matrix
 * @returns {number} Probability density
 */
export function multivariateNormalPDF(x, mu, sigma) {
  const k = x.length;
  const det = calculateDeterminant(sigma);
  const inv = calculateInverse(sigma);

  const diff = x.map((xi, i) => xi - mu[i]);
  const exponent = -0.5 * matrixVectorMultiply(diff, inv, diff);

  const coefficient = 1 / Math.sqrt(Math.pow(2 * Math.PI, k) * det);
  return coefficient * Math.exp(exponent);
}

/**
 * Bernoulli probability mass function
 * @param {number} k - Value (0 or 1)
 * @param {number} p - Success probability
 * @returns {number} Probability
 */
export function bernoulliPMF(k, p) {
  return k === 1 ? p : 1 - p;
}

/**
 * Binomial probability mass function
 * @param {number} k - Number of successes
 * @param {number} n - Number of trials
 * @param {number} p - Success probability
 * @returns {number} Probability
 */
export function binomialPMF(k, n, p) {
  return jStat.binomial.pdf(k, n, p);
}

/**
 * Poisson probability mass function
 * @param {number} k - Number of events
 * @param {number} lambda - Rate parameter
 * @returns {number} Probability
 */
export function poissonPMF(k, lambda) {
  return jStat.poisson.pdf(k, lambda);
}

/**
 * Calculate log-likelihood
 * @param {number[]} data - Observed data
 * @param {number[]} probabilities - Predicted probabilities
 * @returns {number} Log-likelihood value
 */
export function logLikelihood(data, probabilities) {
  let ll = 0;
  for (let i = 0; i < data.length; i++) {
    ll += Math.log(probabilities[i] + 1e-10); // Add small epsilon to avoid log(0)
  }
  return ll;
}

/**
 * Sample from a categorical distribution
 * @param {number[]} probabilities - Array of probabilities (must sum to 1)
 * @returns {number} Sampled category index
 */
export function categoricalSample(probabilities) {
  const r = Math.random();
  let cumsum = 0;

  for (let i = 0; i < probabilities.length; i++) {
    cumsum += probabilities[i];
    if (r < cumsum) {
      return i;
    }
  }

  return probabilities.length - 1;
}

/**
 * Generate random normal samples
 * @param {number} n - Number of samples
 * @param {number} mu - Mean
 * @param {number} sigma - Standard deviation
 * @returns {number[]} Array of samples
 */
export function randomNormal(n, mu = 0, sigma = 1) {
  return Array.from({ length: n }, () => jStat.normal.sample(mu, sigma));
}

/**
 * Generate random uniform samples
 * @param {number} n - Number of samples
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number[]} Array of samples
 */
export function randomUniform(n, min = 0, max = 1) {
  return Array.from({ length: n }, () => min + Math.random() * (max - min));
}

// Helper functions
function calculateDeterminant(matrix) {
  const n = matrix.length;
  if (n === 1) return matrix[0][0];
  if (n === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];

  let det = 0;
  for (let j = 0; j < n; j++) {
    det += Math.pow(-1, j) * matrix[0][j] * calculateDeterminant(getMinor(matrix, 0, j));
  }
  return det;
}

function getMinor(matrix, row, col) {
  return matrix
    .filter((_, i) => i !== row)
    .map(row => row.filter((_, j) => j !== col));
}

function calculateInverse(matrix) {
  const n = matrix.length;
  const identity = Array(n).fill(0).map((_, i) => Array(n).fill(0).map((_, j) => i === j ? 1 : 0));
  const augmented = matrix.map((row, i) => [...row, ...identity[i]]);

  // Gaussian elimination
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(augmented[k][i]) > Math.abs(augmented[maxRow][i])) {
        maxRow = k;
      }
    }
    [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];

    const pivot = augmented[i][i];
    for (let j = 0; j < 2 * n; j++) {
      augmented[i][j] /= pivot;
    }

    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = augmented[k][i];
        for (let j = 0; j < 2 * n; j++) {
          augmented[k][j] -= factor * augmented[i][j];
        }
      }
    }
  }

  return augmented.map(row => row.slice(n));
}

function matrixVectorMultiply(v, M, w) {
  const temp = M.map(row => row.reduce((sum, val, i) => sum + val * w[i], 0));
  return v.reduce((sum, val, i) => sum + val * temp[i], 0);
}

export default {
  mean,
  variance,
  standardDeviation,
  median,
  mode,
  covariance,
  correlation,
  covarianceMatrix,
  normalPDF,
  normalCDF,
  multivariateNormalPDF,
  bernoulliPMF,
  binomialPMF,
  poissonPMF,
  logLikelihood,
  categoricalSample,
  randomNormal,
  randomUniform
};
