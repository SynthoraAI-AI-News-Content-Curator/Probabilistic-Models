/**
 * Particle Filter (Sequential Monte Carlo)
 * Implements particle filtering for nonlinear/non-Gaussian state estimation
 */

import { validatePositiveInteger, validateNumberArray } from '../../utils/validation.js';
import { categoricalSample } from '../../utils/statistics.js';

export class ParticleFilter {
  /**
   * Create a Particle Filter
   * @param {number} nParticles - Number of particles
   * @param {number} stateDim - Dimension of state vector
   * @param {Function} transitionFn - State transition function f(x, noise)
   * @param {Function} observationFn - Observation function h(x)
   * @param {Function} observationLikelihood - Likelihood p(z|x)
   * @param {Function} initialSampler - Function to sample initial states
   */
  constructor(nParticles, stateDim, transitionFn, observationFn, observationLikelihood, initialSampler) {
    validatePositiveInteger(nParticles, 'nParticles');
    validatePositiveInteger(stateDim, 'stateDim');

    this.nParticles = nParticles;
    this.stateDim = stateDim;
    this.transitionFn = transitionFn;
    this.observationFn = observationFn;
    this.observationLikelihood = observationLikelihood;

    // Initialize particles
    this.particles = [];
    this.weights = new Array(nParticles).fill(1 / nParticles);

    for (let i = 0; i < nParticles; i++) {
      this.particles.push(initialSampler());
    }

    this.effectiveSampleSize = nParticles;
    this.stateHistory = [];
    this.weightHistory = [];
  }

  /**
   * Prediction step - propagate particles through dynamics
   */
  predict() {
    // Apply transition function to each particle
    for (let i = 0; i < this.nParticles; i++) {
      this.particles[i] = this.transitionFn(this.particles[i]);
    }
  }

  /**
   * Update step - weight particles based on observation
   * @param {number[]} observation - Observed measurement
   */
  update(observation) {
    validateNumberArray(observation, 'observation');

    // Update weights based on observation likelihood
    for (let i = 0; i < this.nParticles; i++) {
      const predictedObs = this.observationFn(this.particles[i]);
      this.weights[i] *= this.observationLikelihood(observation, predictedObs, this.particles[i]);
    }

    // Normalize weights
    const sumWeights = this.weights.reduce((sum, w) => sum + w, 0);

    if (sumWeights > 0) {
      this.weights = this.weights.map(w => w / sumWeights);
    } else {
      // If all weights are zero, reset to uniform
      this.weights = new Array(this.nParticles).fill(1 / this.nParticles);
    }

    // Calculate effective sample size
    this.effectiveSampleSize = 1 / this.weights.reduce((sum, w) => sum + w * w, 0);
  }

  /**
   * Resample particles (systematic resampling)
   * @param {number} threshold - Resample when ESS < threshold * nParticles
   */
  resample(threshold = 0.5) {
    if (this.effectiveSampleSize < threshold * this.nParticles) {
      const newParticles = [];
      const newWeights = new Array(this.nParticles).fill(1 / this.nParticles);

      // Systematic resampling
      const u0 = Math.random() / this.nParticles;
      let cumsum = 0;
      let i = 0;

      for (let j = 0; j < this.nParticles; j++) {
        const u = u0 + j / this.nParticles;

        while (cumsum < u && i < this.nParticles) {
          cumsum += this.weights[i];
          i++;
        }

        newParticles.push([...this.particles[Math.max(0, i - 1)]]);
      }

      this.particles = newParticles;
      this.weights = newWeights;
      this.effectiveSampleSize = this.nParticles;
    }
  }

  /**
   * Run one complete filter cycle
   * @param {number[]} observation - Measurement
   * @param {boolean} doResample - Whether to resample
   * @returns {Object} State estimate
   */
  filter(observation, doResample = true) {
    this.predict();
    this.update(observation);

    if (doResample) {
      this.resample();
    }

    const estimate = this.getStateEstimate();

    // Store history
    this.stateHistory.push(estimate.mean);
    this.weightHistory.push([...this.weights]);

    return estimate;
  }

  /**
   * Batch filter multiple measurements
   * @param {number[][]} measurements - Array of measurements
   * @param {boolean} doResample - Whether to resample
   * @returns {Object} Arrays of state estimates
   */
  batchFilter(measurements, doResample = true) {
    const means = [];
    const covariances = [];

    for (const z of measurements) {
      const estimate = this.filter(z, doResample);
      means.push(estimate.mean);
      covariances.push(estimate.covariance);
    }

    return { means, covariances };
  }

  /**
   * Get state estimate (weighted mean and covariance)
   * @returns {Object} State estimate
   */
  getStateEstimate() {
    // Weighted mean
    const mean = new Array(this.stateDim).fill(0);

    for (let i = 0; i < this.nParticles; i++) {
      for (let d = 0; d < this.stateDim; d++) {
        mean[d] += this.weights[i] * this.particles[i][d];
      }
    }

    // Weighted covariance
    const covariance = Array(this.stateDim).fill(0).map(() => Array(this.stateDim).fill(0));

    for (let i = 0; i < this.nParticles; i++) {
      for (let d1 = 0; d1 < this.stateDim; d1++) {
        for (let d2 = 0; d2 < this.stateDim; d2++) {
          const diff1 = this.particles[i][d1] - mean[d1];
          const diff2 = this.particles[i][d2] - mean[d2];
          covariance[d1][d2] += this.weights[i] * diff1 * diff2;
        }
      }
    }

    return { mean, covariance };
  }

  /**
   * Get particles and weights
   * @returns {Object} Particles and weights
   */
  getParticles() {
    return {
      particles: this.particles.map(p => [...p]),
      weights: [...this.weights]
    };
  }

  /**
   * Get effective sample size
   * @returns {number} ESS
   */
  getESS() {
    return this.effectiveSampleSize;
  }

  /**
   * Get state history
   * @returns {Object} State and weight histories
   */
  getHistory() {
    return {
      states: this.stateHistory,
      weights: this.weightHistory
    };
  }
}

export class AuxiliaryParticleFilter extends ParticleFilter {
  /**
   * Auxiliary Particle Filter (improves proposal distribution)
   * @param {number} nParticles - Number of particles
   * @param {number} stateDim - Dimension of state
   * @param {Function} transitionFn - State transition function
   * @param {Function} observationFn - Observation function
   * @param {Function} observationLikelihood - Likelihood function
   * @param {Function} initialSampler - Initial particle sampler
   * @param {Function} auxiliaryFn - Auxiliary function for proposal (optional)
   */
  constructor(nParticles, stateDim, transitionFn, observationFn, observationLikelihood, initialSampler, auxiliaryFn = null) {
    super(nParticles, stateDim, transitionFn, observationFn, observationLikelihood, initialSampler);

    this.auxiliaryFn = auxiliaryFn || ((particle) => this.transitionFn(particle));
  }

  /**
   * Auxiliary particle filter update
   * @param {number[]} observation - Measurement
   */
  filter(observation, doResample = true) {
    // Step 1: Calculate auxiliary weights
    const auxWeights = [];

    for (let i = 0; i < this.nParticles; i++) {
      const auxParticle = this.auxiliaryFn(this.particles[i]);
      const predictedObs = this.observationFn(auxParticle);
      const likelihood = this.observationLikelihood(observation, predictedObs, auxParticle);
      auxWeights.push(this.weights[i] * likelihood);
    }

    // Normalize auxiliary weights
    const sumAuxWeights = auxWeights.reduce((sum, w) => sum + w, 0);
    const normAuxWeights = auxWeights.map(w => w / sumAuxWeights);

    // Step 2: Resample based on auxiliary weights
    const resampledIndices = [];
    for (let i = 0; i < this.nParticles; i++) {
      resampledIndices.push(categoricalSample(normAuxWeights));
    }

    const oldParticles = this.particles.map(p => [...p]);
    const oldWeights = [...this.weights];

    // Step 3: Propagate resampled particles
    for (let i = 0; i < this.nParticles; i++) {
      const idx = resampledIndices[i];
      this.particles[i] = this.transitionFn(oldParticles[idx]);
    }

    // Step 4: Calculate importance weights
    for (let i = 0; i < this.nParticles; i++) {
      const idx = resampledIndices[i];
      const predictedObs = this.observationFn(this.particles[i]);
      const likelihood = this.observationLikelihood(observation, predictedObs, this.particles[i]);

      const auxParticle = this.auxiliaryFn(oldParticles[idx]);
      const auxPredictedObs = this.observationFn(auxParticle);
      const auxLikelihood = this.observationLikelihood(observation, auxPredictedObs, auxParticle);

      this.weights[i] = likelihood / (auxLikelihood + 1e-10);
    }

    // Normalize weights
    const sumWeights = this.weights.reduce((sum, w) => sum + w, 0);
    this.weights = this.weights.map(w => w / sumWeights);

    // Calculate ESS
    this.effectiveSampleSize = 1 / this.weights.reduce((sum, w) => sum + w * w, 0);

    const estimate = this.getStateEstimate();
    this.stateHistory.push(estimate.mean);
    this.weightHistory.push([...this.weights]);

    return estimate;
  }
}

/**
 * Regularized Particle Filter (adds jitter to prevent sample impoverishment)
 */
export class RegularizedParticleFilter extends ParticleFilter {
  /**
   * Create regularized particle filter
   * @param {...} Same as ParticleFilter
   * @param {number} bandwidth - Kernel bandwidth for regularization
   */
  constructor(nParticles, stateDim, transitionFn, observationFn, observationLikelihood, initialSampler, bandwidth = null) {
    super(nParticles, stateDim, transitionFn, observationFn, observationLikelihood, initialSampler);

    // Silverman's rule of thumb for bandwidth
    this.bandwidth = bandwidth || Math.pow(this.nParticles, -1 / (stateDim + 4));
  }

  /**
   * Resample with regularization (add jitter)
   */
  resample(threshold = 0.5) {
    if (this.effectiveSampleSize < threshold * this.nParticles) {
      // Standard resampling first
      super.resample(threshold);

      // Add jitter based on empirical covariance
      const estimate = this.getStateEstimate();
      const std = estimate.covariance.map(row =>
        row.map(val => Math.sqrt(Math.abs(val)))
      );

      for (let i = 0; i < this.nParticles; i++) {
        for (let d = 0; d < this.stateDim; d++) {
          // Add Gaussian jitter
          const u1 = Math.random();
          const u2 = Math.random();
          const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
          this.particles[i][d] += this.bandwidth * std[d][d] * z;
        }
      }
    }
  }
}

export default {
  ParticleFilter,
  AuxiliaryParticleFilter,
  RegularizedParticleFilter
};
