/**
 * Gaussian Process Regression
 * Implements Gaussian Processes for regression and prediction
 */

import { Matrix } from 'ml-matrix';
import { inverse, add, multiply } from '../../utils/matrix.js';
import { validateNumberArray } from '../../utils/validation.js';

export class GaussianProcess {
  /**
   * Create a Gaussian Process
   * @param {Function} kernel - Kernel function k(x1, x2)
   * @param {number} noise - Observation noise variance
   */
  constructor(kernel = null, noise = 1e-6) {
    // Default: RBF (Radial Basis Function) kernel
    this.kernel = kernel || ((x1, x2, lengthScale = 1.0, variance = 1.0) => {
      const dist = this._squaredDistance(x1, x2);
      return variance * Math.exp(-dist / (2 * lengthScale ** 2));
    });

    this.noise = noise;
    this.X_train = null;
    this.y_train = null;
    this.K_inv = null;
    this.lengthScale = 1.0;
    this.variance = 1.0;
    this.trained = false;
  }

  /**
   * Set kernel hyperparameters
   * @param {number} lengthScale - Length scale parameter
   * @param {number} variance - Variance parameter
   */
  setHyperparameters(lengthScale, variance) {
    this.lengthScale = lengthScale;
    this.variance = variance;
  }

  /**
   * Fit the Gaussian Process to training data
   * @param {number[][]} X - Training inputs (n_samples x n_features)
   * @param {number[]} y - Training outputs (n_samples)
   */
  fit(X, y) {
    if (X.length !== y.length) {
      throw new Error('X and y must have same number of samples');
    }

    this.X_train = X.map(x => Array.isArray(x) ? x : [x]);
    this.y_train = y;

    // Compute kernel matrix K(X, X)
    const n = X.length;
    const K = this._computeKernelMatrix(this.X_train, this.X_train);

    // Add noise to diagonal
    for (let i = 0; i < n; i++) {
      K.set(i, i, K.get(i, i) + this.noise);
    }

    // Compute inverse of K
    this.K_inv = K.inverse();
    this.trained = true;
  }

  /**
   * Predict mean and variance at test points
   * @param {number[][]} X_test - Test inputs
   * @param {boolean} returnStd - Return standard deviation instead of variance
   * @returns {Object} Predictions with mean and uncertainty
   */
  predict(X_test, returnStd = false) {
    if (!this.trained) {
      throw new Error('Model must be trained before prediction');
    }

    const X_test_arr = X_test.map(x => Array.isArray(x) ? x : [x]);
    const n_test = X_test_arr.length;

    // Compute K(X_test, X_train)
    const K_star = this._computeKernelMatrix(X_test_arr, this.X_train);

    // Compute K(X_test, X_test)
    const K_star_star = this._computeKernelMatrix(X_test_arr, X_test_arr);

    // Compute mean: K_star * K_inv * y
    const mean = [];
    for (let i = 0; i < n_test; i++) {
      let mu = 0;
      for (let j = 0; j < this.X_train.length; j++) {
        for (let k = 0; k < this.X_train.length; k++) {
          mu += K_star.get(i, j) * this.K_inv.get(j, k) * this.y_train[k];
        }
      }
      mean.push(mu);
    }

    // Compute variance: K_star_star - K_star * K_inv * K_star^T
    const variance = [];
    for (let i = 0; i < n_test; i++) {
      let var_i = K_star_star.get(i, i);

      for (let j = 0; j < this.X_train.length; j++) {
        for (let k = 0; k < this.X_train.length; k++) {
          var_i -= K_star.get(i, j) * this.K_inv.get(j, k) * K_star.get(i, k);
        }
      }

      variance.push(Math.max(var_i, 0)); // Ensure non-negative
    }

    const uncertainty = returnStd ? variance.map(v => Math.sqrt(v)) : variance;

    return { mean, uncertainty };
  }

  /**
   * Sample from the posterior distribution
   * @param {number[][]} X_test - Test inputs
   * @param {number} nSamples - Number of samples
   * @returns {number[][]} Samples from posterior (n_samples x n_test)
   */
  sample(X_test, nSamples = 1) {
    const { mean, uncertainty } = this.predict(X_test, false);
    const n_test = X_test.length;

    const samples = [];
    for (let s = 0; s < nSamples; s++) {
      const sample = [];
      for (let i = 0; i < n_test; i++) {
        // Sample from N(mean[i], uncertainty[i])
        const std = Math.sqrt(uncertainty[i]);
        const u1 = Math.random();
        const u2 = Math.random();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        sample.push(mean[i] + std * z);
      }
      samples.push(sample);
    }

    return samples;
  }

  /**
   * Compute log marginal likelihood (for hyperparameter optimization)
   * @returns {number} Log marginal likelihood
   */
  logMarginalLikelihood() {
    if (!this.trained) {
      throw new Error('Model must be trained');
    }

    const n = this.y_train.length;

    // Compute K
    const K = this._computeKernelMatrix(this.X_train, this.X_train);
    for (let i = 0; i < n; i++) {
      K.set(i, i, K.get(i, i) + this.noise);
    }

    // Compute log determinant
    const logDet = this._logDeterminant(K);

    // Compute y^T * K_inv * y
    let yKy = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        yKy += this.y_train[i] * this.K_inv.get(i, j) * this.y_train[j];
      }
    }

    // Log marginal likelihood
    const lml = -0.5 * yKy - 0.5 * logDet - 0.5 * n * Math.log(2 * Math.PI);

    return lml;
  }

  /**
   * Optimize hyperparameters using grid search
   * @param {number[][]} X - Training inputs
   * @param {number[]} y - Training outputs
   * @param {number[]} lengthScales - Length scale values to try
   * @param {number[]} variances - Variance values to try
   * @returns {Object} Best hyperparameters
   */
  optimizeHyperparameters(X, y, lengthScales = [0.1, 0.5, 1.0, 2.0], variances = [0.5, 1.0, 2.0]) {
    let bestLML = -Infinity;
    let bestLS = null;
    let bestVar = null;

    for (const ls of lengthScales) {
      for (const var_ of variances) {
        this.setHyperparameters(ls, var_);
        this.fit(X, y);

        const lml = this.logMarginalLikelihood();

        if (lml > bestLML) {
          bestLML = lml;
          bestLS = ls;
          bestVar = var_;
        }
      }
    }

    // Set best hyperparameters
    this.setHyperparameters(bestLS, bestVar);
    this.fit(X, y);

    return {
      lengthScale: bestLS,
      variance: bestVar,
      logMarginalLikelihood: bestLML
    };
  }

  /**
   * Compute kernel matrix
   * @param {number[][]} X1 - First set of points
   * @param {number[][]} X2 - Second set of points
   * @returns {Matrix} Kernel matrix
   */
  _computeKernelMatrix(X1, X2) {
    const n1 = X1.length;
    const n2 = X2.length;
    const K = Matrix.zeros(n1, n2);

    for (let i = 0; i < n1; i++) {
      for (let j = 0; j < n2; j++) {
        K.set(i, j, this.kernel(X1[i], X2[j], this.lengthScale, this.variance));
      }
    }

    return K;
  }

  /**
   * Compute squared Euclidean distance between two points
   * @param {number[]} x1 - First point
   * @param {number[]} x2 - Second point
   * @returns {number} Squared distance
   */
  _squaredDistance(x1, x2) {
    return x1.reduce((sum, val, i) => sum + (val - x2[i]) ** 2, 0);
  }

  /**
   * Compute log determinant of a matrix
   * @param {Matrix} matrix - Input matrix
   * @returns {number} Log determinant
   */
  _logDeterminant(matrix) {
    // Use Cholesky decomposition: log|K| = 2 * sum(log(diag(L)))
    try {
      const L = matrix.clone();
      const n = L.rows;

      // Cholesky decomposition
      for (let i = 0; i < n; i++) {
        for (let j = 0; j <= i; j++) {
          let sum = 0;
          for (let k = 0; k < j; k++) {
            sum += L.get(i, k) * L.get(j, k);
          }

          if (i === j) {
            L.set(i, j, Math.sqrt(Math.max(L.get(i, j) - sum, 1e-10)));
          } else {
            L.set(i, j, (L.get(i, j) - sum) / L.get(j, j));
          }
        }
      }

      // Compute log determinant
      let logDet = 0;
      for (let i = 0; i < n; i++) {
        logDet += Math.log(L.get(i, i));
      }

      return 2 * logDet;
    } catch {
      // Fallback: use eigenvalues
      const det = matrix.det();
      return Math.log(Math.abs(det) + 1e-10);
    }
  }
}

/**
 * Pre-defined kernel functions
 */
export const Kernels = {
  /**
   * Radial Basis Function (RBF) / Squared Exponential kernel
   */
  RBF: (x1, x2, lengthScale = 1.0, variance = 1.0) => {
    const dist = x1.reduce((sum, val, i) => sum + (val - x2[i]) ** 2, 0);
    return variance * Math.exp(-dist / (2 * lengthScale ** 2));
  },

  /**
   * Matern kernel (nu = 3/2)
   */
  Matern32: (x1, x2, lengthScale = 1.0, variance = 1.0) => {
    const dist = Math.sqrt(x1.reduce((sum, val, i) => sum + (val - x2[i]) ** 2, 0));
    const r = Math.sqrt(3) * dist / lengthScale;
    return variance * (1 + r) * Math.exp(-r);
  },

  /**
   * Matern kernel (nu = 5/2)
   */
  Matern52: (x1, x2, lengthScale = 1.0, variance = 1.0) => {
    const dist = Math.sqrt(x1.reduce((sum, val, i) => sum + (val - x2[i]) ** 2, 0));
    const r = Math.sqrt(5) * dist / lengthScale;
    return variance * (1 + r + r ** 2 / 3) * Math.exp(-r);
  },

  /**
   * Linear kernel
   */
  Linear: (x1, x2, variance = 1.0) => {
    const dot = x1.reduce((sum, val, i) => sum + val * x2[i], 0);
    return variance * dot;
  },

  /**
   * Polynomial kernel
   */
  Polynomial: (x1, x2, degree = 2, variance = 1.0) => {
    const dot = x1.reduce((sum, val, i) => sum + val * x2[i], 0);
    return variance * Math.pow(1 + dot, degree);
  },

  /**
   * Periodic kernel
   */
  Periodic: (x1, x2, period = 1.0, lengthScale = 1.0, variance = 1.0) => {
    const dist = Math.sqrt(x1.reduce((sum, val, i) => sum + (val - x2[i]) ** 2, 0));
    const sin_term = Math.sin(Math.PI * dist / period);
    return variance * Math.exp(-2 * sin_term ** 2 / lengthScale ** 2);
  }
};

export default GaussianProcess;
