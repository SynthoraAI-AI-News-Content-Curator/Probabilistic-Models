/**
 * Normal (Gaussian) Distribution
 * Implements univariate and multivariate normal distributions
 */

import { validateNumber, validateNumberArray, validateMatrix } from '../../utils/validation.js';
import { Matrix } from 'ml-matrix';

export class Normal {
  /**
   * Create a Normal distribution
   * @param {number} mu - Mean
   * @param {number} sigma - Standard deviation
   */
  constructor(mu = 0, sigma = 1) {
    validateNumber(mu, 'mu');
    validateNumber(sigma, 'sigma');

    if (sigma <= 0) {
      throw new Error('sigma must be positive');
    }

    this.mu = mu;
    this.sigma = sigma;
    this.variance = sigma ** 2;
  }

  /**
   * Probability density function
   * @param {number} x - Value to evaluate
   * @returns {number} PDF value
   */
  pdf(x) {
    validateNumber(x, 'x');
    const coefficient = 1 / (this.sigma * Math.sqrt(2 * Math.PI));
    const exponent = -((x - this.mu) ** 2) / (2 * this.variance);
    return coefficient * Math.exp(exponent);
  }

  /**
   * Log probability density function
   * @param {number} x - Value to evaluate
   * @returns {number} Log PDF value
   */
  logPdf(x) {
    validateNumber(x, 'x');
    const logCoeff = -Math.log(this.sigma) - 0.5 * Math.log(2 * Math.PI);
    const exponent = -((x - this.mu) ** 2) / (2 * this.variance);
    return logCoeff + exponent;
  }

  /**
   * Cumulative distribution function
   * @param {number} x - Value to evaluate
   * @returns {number} CDF value
   */
  cdf(x) {
    validateNumber(x, 'x');
    const z = (x - this.mu) / this.sigma;
    return 0.5 * (1 + this._erf(z / Math.sqrt(2)));
  }

  /**
   * Quantile function (inverse CDF)
   * @param {number} p - Probability
   * @returns {number} Quantile value
   */
  quantile(p) {
    if (p < 0 || p > 1) {
      throw new Error('p must be between 0 and 1');
    }

    if (p === 0) return -Infinity;
    if (p === 1) return Infinity;
    if (p === 0.5) return this.mu;

    // Approximation using inverse error function
    const z = Math.sqrt(2) * this._erfInv(2 * p - 1);
    return this.mu + this.sigma * z;
  }

  /**
   * Sample from the distribution
   * @param {number} n - Number of samples
   * @returns {number[]} Array of samples
   */
  sample(n = 1) {
    const samples = [];

    for (let i = 0; i < n; i++) {
      // Box-Muller transform
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      samples.push(this.mu + this.sigma * z);
    }

    return n === 1 ? samples[0] : samples;
  }

  /**
   * Calculate mean
   * @returns {number} Mean
   */
  mean() {
    return this.mu;
  }

  /**
   * Calculate variance
   * @returns {number} Variance
   */
  var() {
    return this.variance;
  }

  /**
   * Calculate standard deviation
   * @returns {number} Standard deviation
   */
  std() {
    return this.sigma;
  }

  /**
   * Error function (erf)
   * @param {number} x - Input value
   * @returns {number} erf(x)
   */
  _erf(x) {
    // Abramowitz and Stegun approximation
    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);

    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return sign * y;
  }

  /**
   * Inverse error function
   * @param {number} x - Input value
   * @returns {number} erf^(-1)(x)
   */
  _erfInv(x) {
    // Approximation for inverse error function
    const a = 0.147;
    const b = 2 / (Math.PI * a) + Math.log(1 - x ** 2) / 2;
    const sqrt1 = Math.sqrt(b ** 2 - Math.log(1 - x ** 2) / a);
    const sqrt2 = Math.sqrt(sqrt1 - b);

    return Math.sign(x) * sqrt2;
  }
}

export class MultivariateNormal {
  /**
   * Create a Multivariate Normal distribution
   * @param {number[]} mu - Mean vector
   * @param {number[][]} sigma - Covariance matrix
   */
  constructor(mu, sigma) {
    validateNumberArray(mu, 'mu');
    validateMatrix(sigma, 'sigma');

    if (mu.length !== sigma.length || mu.length !== sigma[0].length) {
      throw new Error('Dimensions of mu and sigma must match');
    }

    this.mu = mu;
    this.sigma = new Matrix(sigma);
    this.dim = mu.length;

    // Compute Cholesky decomposition for sampling
    try {
      this.L = this._cholesky(this.sigma);
    } catch (e) {
      throw new Error('Covariance matrix must be positive definite');
    }

    // Compute inverse and determinant for PDF
    this.sigmaInv = this.sigma.inverse();
    this.sigmaDet = this._determinant(this.sigma);
  }

  /**
   * Probability density function
   * @param {number[]} x - Point to evaluate
   * @returns {number} PDF value
   */
  pdf(x) {
    validateNumberArray(x, 'x');

    if (x.length !== this.dim) {
      throw new Error(`x must have dimension ${this.dim}`);
    }

    const diff = x.map((xi, i) => xi - this.mu[i]);
    const diffMatrix = Matrix.columnVector(diff);

    const mahalanobis = diffMatrix.transpose()
      .mmul(this.sigmaInv)
      .mmul(diffMatrix)
      .get(0, 0);

    const coefficient = 1 / Math.sqrt(Math.pow(2 * Math.PI, this.dim) * this.sigmaDet);
    return coefficient * Math.exp(-0.5 * mahalanobis);
  }

  /**
   * Log probability density function
   * @param {number[]} x - Point to evaluate
   * @returns {number} Log PDF value
   */
  logPdf(x) {
    validateNumberArray(x, 'x');

    if (x.length !== this.dim) {
      throw new Error(`x must have dimension ${this.dim}`);
    }

    const diff = x.map((xi, i) => xi - this.mu[i]);
    const diffMatrix = Matrix.columnVector(diff);

    const mahalanobis = diffMatrix.transpose()
      .mmul(this.sigmaInv)
      .mmul(diffMatrix)
      .get(0, 0);

    const logCoeff = -0.5 * (this.dim * Math.log(2 * Math.PI) + Math.log(this.sigmaDet));
    return logCoeff - 0.5 * mahalanobis;
  }

  /**
   * Sample from the distribution
   * @param {number} n - Number of samples
   * @returns {number[][]} Array of samples
   */
  sample(n = 1) {
    const samples = [];

    for (let i = 0; i < n; i++) {
      // Generate standard normal samples
      const z = [];
      for (let j = 0; j < this.dim; j++) {
        const u1 = Math.random();
        const u2 = Math.random();
        z.push(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
      }

      // Transform: x = mu + L * z
      const zMatrix = Matrix.columnVector(z);
      const xMatrix = this.L.mmul(zMatrix);
      const x = xMatrix.to1DArray().map((val, j) => val + this.mu[j]);

      samples.push(x);
    }

    return n === 1 ? samples[0] : samples;
  }

  /**
   * Calculate mean
   * @returns {number[]} Mean vector
   */
  mean() {
    return [...this.mu];
  }

  /**
   * Calculate covariance
   * @returns {number[][]} Covariance matrix
   */
  covariance() {
    return this.sigma.to2DArray();
  }

  /**
   * Cholesky decomposition
   * @param {Matrix} A - Positive definite matrix
   * @returns {Matrix} Lower triangular matrix L
   */
  _cholesky(A) {
    const n = A.rows;
    const L = Matrix.zeros(n, n);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = 0;

        for (let k = 0; k < j; k++) {
          sum += L.get(i, k) * L.get(j, k);
        }

        if (i === j) {
          const val = A.get(i, i) - sum;
          if (val <= 0) {
            throw new Error('Matrix is not positive definite');
          }
          L.set(i, j, Math.sqrt(val));
        } else {
          L.set(i, j, (A.get(i, j) - sum) / L.get(j, j));
        }
      }
    }

    return L;
  }

  /**
   * Calculate determinant
   * @param {Matrix} A - Matrix
   * @returns {number} Determinant
   */
  _determinant(A) {
    if (A.rows === 1) return A.get(0, 0);
    if (A.rows === 2) {
      return A.get(0, 0) * A.get(1, 1) - A.get(0, 1) * A.get(1, 0);
    }

    // Use Cholesky: det(A) = det(L)^2 = product(diag(L))^2
    const L = this._cholesky(A);
    let det = 1;
    for (let i = 0; i < L.rows; i++) {
      det *= L.get(i, i);
    }
    return det ** 2;
  }
}

export default { Normal, MultivariateNormal };
