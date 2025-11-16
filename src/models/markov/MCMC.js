/**
 * Markov Chain Monte Carlo (MCMC) Sampling
 * Implements Metropolis-Hastings and Gibbs sampling algorithms
 */

import { randomNormal, randomUniform } from '../../utils/statistics.js';
import { validatePositiveInteger } from '../../utils/validation.js';

export class MetropolisHastings {
  /**
   * Create a Metropolis-Hastings sampler
   * @param {Function} targetLogPDF - Log of target probability density function
   * @param {Function} proposalSampler - Function to sample from proposal distribution
   * @param {number} dimension - Dimension of the parameter space
   */
  constructor(targetLogPDF, proposalSampler = null, dimension = 1) {
    this.targetLogPDF = targetLogPDF;
    this.dimension = dimension;

    // Default proposal: random walk with Gaussian perturbation
    this.proposalSampler = proposalSampler || ((current) => {
      const stepSize = 0.5;
      return current.map(x => x + stepSize * (Math.random() - 0.5) * 2);
    });
  }

  /**
   * Run Metropolis-Hastings sampling
   * @param {number} nSamples - Number of samples to generate
   * @param {number[]} initialState - Initial state
   * @param {number} burnIn - Number of burn-in samples to discard
   * @param {number} thin - Thinning interval
   * @returns {Object} Samples and acceptance rate
   */
  sample(nSamples, initialState = null, burnIn = 1000, thin = 1) {
    validatePositiveInteger(nSamples, 'nSamples');
    validatePositiveInteger(burnIn, 'burnIn');
    validatePositiveInteger(thin, 'thin');

    // Initialize
    let current = initialState || Array(this.dimension).fill(0);
    let currentLogProb = this.targetLogPDF(current);

    const samples = [];
    let acceptCount = 0;
    const totalIterations = burnIn + nSamples * thin;

    for (let i = 0; i < totalIterations; i++) {
      // Propose new state
      const proposed = this.proposalSampler(current);
      const proposedLogProb = this.targetLogPDF(proposed);

      // Compute acceptance probability (in log space)
      const logAcceptProb = proposedLogProb - currentLogProb;
      const acceptProb = Math.min(1, Math.exp(logAcceptProb));

      // Accept or reject
      if (Math.random() < acceptProb) {
        current = proposed;
        currentLogProb = proposedLogProb;
        acceptCount++;
      }

      // Store sample (after burn-in and thinning)
      if (i >= burnIn && (i - burnIn) % thin === 0) {
        samples.push([...current]);
      }
    }

    const acceptanceRate = acceptCount / totalIterations;

    return {
      samples,
      acceptanceRate,
      effectiveSampleSize: samples.length
    };
  }

  /**
   * Adaptive Metropolis-Hastings with automatic step size tuning
   * @param {number} nSamples - Number of samples
   * @param {number[]} initialState - Initial state
   * @param {number} burnIn - Burn-in period
   * @param {number} targetAcceptance - Target acceptance rate
   * @returns {Object} Samples and diagnostics
   */
  adaptiveSample(nSamples, initialState = null, burnIn = 1000, targetAcceptance = 0.234) {
    let current = initialState || Array(this.dimension).fill(0);
    let currentLogProb = this.targetLogPDF(current);
    let stepSize = 1.0;

    const samples = [];
    const acceptanceHistory = [];
    let acceptCount = 0;

    const totalIterations = burnIn + nSamples;

    for (let i = 0; i < totalIterations; i++) {
      // Adaptive step size adjustment during burn-in
      if (i < burnIn && i > 0 && i % 100 === 0) {
        const recentAcceptance = acceptCount / i;
        if (recentAcceptance > targetAcceptance) {
          stepSize *= 1.1;
        } else {
          stepSize *= 0.9;
        }
      }

      // Propose with current step size
      const proposed = current.map(x => x + stepSize * (Math.random() - 0.5) * 2);
      const proposedLogProb = this.targetLogPDF(proposed);

      // Metropolis acceptance
      const logAcceptProb = proposedLogProb - currentLogProb;
      const accepted = Math.random() < Math.min(1, Math.exp(logAcceptProb));

      if (accepted) {
        current = proposed;
        currentLogProb = proposedLogProb;
        acceptCount++;
      }

      // Store sample after burn-in
      if (i >= burnIn) {
        samples.push([...current]);
        acceptanceHistory.push(accepted ? 1 : 0);
      }
    }

    return {
      samples,
      acceptanceRate: acceptCount / totalIterations,
      finalStepSize: stepSize,
      acceptanceHistory
    };
  }
}

export class GibbsSampler {
  /**
   * Create a Gibbs sampler
   * @param {Function[]} conditionalSamplers - Array of conditional sampling functions
   * @param {number} dimension - Dimension of the parameter space
   */
  constructor(conditionalSamplers, dimension) {
    this.conditionalSamplers = conditionalSamplers;
    this.dimension = dimension;

    if (conditionalSamplers.length !== dimension) {
      throw new Error('Number of conditional samplers must match dimension');
    }
  }

  /**
   * Run Gibbs sampling
   * @param {number} nSamples - Number of samples to generate
   * @param {number[]} initialState - Initial state
   * @param {number} burnIn - Number of burn-in samples to discard
   * @param {number} thin - Thinning interval
   * @returns {Object} Samples
   */
  sample(nSamples, initialState = null, burnIn = 1000, thin = 1) {
    validatePositiveInteger(nSamples, 'nSamples');
    validatePositiveInteger(burnIn, 'burnIn');
    validatePositiveInteger(thin, 'thin');

    // Initialize
    let current = initialState || Array(this.dimension).fill(0);
    const samples = [];

    const totalIterations = burnIn + nSamples * thin;

    for (let i = 0; i < totalIterations; i++) {
      // Update each variable in turn
      for (let j = 0; j < this.dimension; j++) {
        current[j] = this.conditionalSamplers[j](current, j);
      }

      // Store sample (after burn-in and thinning)
      if (i >= burnIn && (i - burnIn) % thin === 0) {
        samples.push([...current]);
      }
    }

    return { samples };
  }
}

export class HamiltonianMonteCarlo {
  /**
   * Hamiltonian Monte Carlo (HMC) sampler
   * @param {Function} logPDF - Log probability density function
   * @param {Function} gradLogPDF - Gradient of log PDF
   * @param {number} dimension - Dimension of parameter space
   */
  constructor(logPDF, gradLogPDF, dimension) {
    this.logPDF = logPDF;
    this.gradLogPDF = gradLogPDF;
    this.dimension = dimension;
  }

  /**
   * Leapfrog integrator for Hamiltonian dynamics
   * @param {number[]} q - Position
   * @param {number[]} p - Momentum
   * @param {number} stepSize - Step size
   * @param {number} nSteps - Number of steps
   * @returns {Object} New position and momentum
   */
  leapfrog(q, p, stepSize, nSteps) {
    let qNew = [...q];
    let pNew = [...p];

    // Half step for momentum
    const grad = this.gradLogPDF(qNew);
    pNew = pNew.map((pi, i) => pi + 0.5 * stepSize * grad[i]);

    // Full steps
    for (let i = 0; i < nSteps - 1; i++) {
      // Full step for position
      qNew = qNew.map((qi, j) => qi + stepSize * pNew[j]);

      // Full step for momentum
      const gradNew = this.gradLogPDF(qNew);
      pNew = pNew.map((pi, j) => pi + stepSize * gradNew[j]);
    }

    // Final full step for position
    qNew = qNew.map((qi, j) => qi + stepSize * pNew[j]);

    // Final half step for momentum
    const gradFinal = this.gradLogPDF(qNew);
    pNew = pNew.map((pi, i) => pi + 0.5 * stepSize * gradFinal[i]);

    return { q: qNew, p: pNew };
  }

  /**
   * Hamiltonian (total energy)
   * @param {number[]} q - Position
   * @param {number[]} p - Momentum
   * @returns {number} Hamiltonian value
   */
  hamiltonian(q, p) {
    const potential = -this.logPDF(q);
    const kinetic = 0.5 * p.reduce((sum, pi) => sum + pi * pi, 0);
    return potential + kinetic;
  }

  /**
   * Run HMC sampling
   * @param {number} nSamples - Number of samples
   * @param {number[]} initialState - Initial state
   * @param {number} stepSize - Leapfrog step size
   * @param {number} nLeapfrogSteps - Number of leapfrog steps
   * @param {number} burnIn - Burn-in period
   * @returns {Object} Samples and acceptance rate
   */
  sample(nSamples, initialState = null, stepSize = 0.1, nLeapfrogSteps = 10, burnIn = 1000) {
    let current = initialState || Array(this.dimension).fill(0);
    const samples = [];
    let acceptCount = 0;

    const totalIterations = burnIn + nSamples;

    for (let i = 0; i < totalIterations; i++) {
      // Sample momentum
      const momentum = randomNormal(this.dimension, 0, 1);

      // Current Hamiltonian
      const currentH = this.hamiltonian(current, momentum);

      // Leapfrog integration
      const { q: proposed, p: proposedMomentum } = this.leapfrog(
        current,
        momentum,
        stepSize,
        nLeapfrogSteps
      );

      // Proposed Hamiltonian
      const proposedH = this.hamiltonian(proposed, proposedMomentum);

      // Metropolis acceptance
      const acceptProb = Math.min(1, Math.exp(currentH - proposedH));

      if (Math.random() < acceptProb) {
        current = proposed;
        acceptCount++;
      }

      // Store sample after burn-in
      if (i >= burnIn) {
        samples.push([...current]);
      }
    }

    return {
      samples,
      acceptanceRate: acceptCount / totalIterations
    };
  }
}

/**
 * Compute effective sample size using autocorrelation
 * @param {number[][]} samples - MCMC samples
 * @param {number} maxLag - Maximum lag for autocorrelation
 * @returns {number[]} Effective sample size for each dimension
 */
export function effectiveSampleSize(samples, maxLag = 100) {
  const n = samples.length;
  const dim = samples[0].length;
  const ess = [];

  for (let d = 0; d < dim; d++) {
    const values = samples.map(s => s[d]);
    const mean = values.reduce((sum, v) => sum + v, 0) / n;
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n;

    // Compute autocorrelation
    let sumRho = 1;
    for (let lag = 1; lag < Math.min(maxLag, n / 2); lag++) {
      let cov = 0;
      for (let i = 0; i < n - lag; i++) {
        cov += (values[i] - mean) * (values[i + lag] - mean);
      }
      cov /= (n - lag);

      const rho = cov / variance;
      if (rho < 0.05) break; // Stop when autocorrelation becomes negligible
      sumRho += 2 * rho;
    }

    ess.push(n / sumRho);
  }

  return ess;
}

/**
 * Gelman-Rubin diagnostic for convergence
 * @param {number[][][]} chains - Multiple MCMC chains
 * @returns {number[]} R-hat values for each dimension
 */
export function gelmanRubin(chains) {
  const m = chains.length; // Number of chains
  const n = chains[0].length; // Length of each chain
  const dim = chains[0][0].length;

  const rhat = [];

  for (let d = 0; d < dim; d++) {
    // Chain means
    const chainMeans = chains.map(chain => {
      const values = chain.map(s => s[d]);
      return values.reduce((sum, v) => sum + v, 0) / n;
    });

    // Overall mean
    const overallMean = chainMeans.reduce((sum, m) => sum + m, 0) / m;

    // Between-chain variance
    const B = (n / (m - 1)) * chainMeans.reduce((sum, mean) => sum + (mean - overallMean) ** 2, 0);

    // Within-chain variance
    const W = chains.reduce((sum, chain) => {
      const values = chain.map(s => s[d]);
      const mean = chainMeans[chains.indexOf(chain)];
      const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1);
      return sum + variance;
    }, 0) / m;

    // Pooled variance estimate
    const V = ((n - 1) / n) * W + (1 / n) * B;

    // R-hat statistic
    rhat.push(Math.sqrt(V / W));
  }

  return rhat;
}

export default {
  MetropolisHastings,
  GibbsSampler,
  HamiltonianMonteCarlo,
  effectiveSampleSize,
  gelmanRubin
};
