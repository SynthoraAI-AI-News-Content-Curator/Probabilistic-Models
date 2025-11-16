/**
 * Hidden Markov Model (HMM)
 * Implements discrete Hidden Markov Models with Forward-Backward and Viterbi algorithms
 */

import { Matrix } from 'ml-matrix';
import { validateStochasticMatrix, validateProbabilityDistribution } from '../../utils/validation.js';
import { categoricalSample } from '../../utils/statistics.js';

export class HiddenMarkovModel {
  /**
   * Create a Hidden Markov Model
   * @param {number[][]} transitionMatrix - State transition probability matrix (n_states x n_states)
   * @param {number[][]} emissionMatrix - Emission probability matrix (n_states x n_observations)
   * @param {number[]} initialProb - Initial state probability distribution
   * @param {string[]} stateNames - State names (optional)
   * @param {string[]} observationNames - Observation names (optional)
   */
  constructor(transitionMatrix, emissionMatrix, initialProb, stateNames = null, observationNames = null) {
    validateStochasticMatrix(transitionMatrix, 'transitionMatrix');
    validateStochasticMatrix(emissionMatrix, 'emissionMatrix');
    validateProbabilityDistribution(initialProb, 'initialProb');

    this.n_states = transitionMatrix.length;
    this.n_observations = emissionMatrix[0].length;

    if (emissionMatrix.length !== this.n_states) {
      throw new Error('Emission matrix must have same number of rows as transition matrix');
    }

    if (initialProb.length !== this.n_states) {
      throw new Error('Initial probability must have same length as number of states');
    }

    this.A = new Matrix(transitionMatrix); // Transition matrix
    this.B = new Matrix(emissionMatrix); // Emission matrix
    this.pi = initialProb; // Initial probabilities

    this.stateNames = stateNames || Array.from({ length: this.n_states }, (_, i) => `S${i}`);
    this.observationNames = observationNames || Array.from({ length: this.n_observations }, (_, i) => `O${i}`);
  }

  /**
   * Generate a sequence of observations and hidden states
   * @param {number} length - Length of sequence
   * @param {boolean} returnIndices - Return indices instead of names
   * @returns {Object} Object containing observations and states
   */
  generate(length, returnIndices = false) {
    if (length <= 0) {
      throw new Error('Sequence length must be positive');
    }

    const states = [];
    const observations = [];

    // Sample initial state
    let currentState = categoricalSample(this.pi);

    for (let t = 0; t < length; t++) {
      // Record state
      states.push(returnIndices ? currentState : this.stateNames[currentState]);

      // Sample observation from current state
      const emissionProbs = this.B.getRow(currentState);
      const observation = categoricalSample(emissionProbs);
      observations.push(returnIndices ? observation : this.observationNames[observation]);

      // Transition to next state
      if (t < length - 1) {
        const transitionProbs = this.A.getRow(currentState);
        currentState = categoricalSample(transitionProbs);
      }
    }

    return { states, observations };
  }

  /**
   * Forward algorithm - compute probability of observation sequence
   * @param {Array} observations - Sequence of observations (names or indices)
   * @returns {Object} Object containing forward probabilities and total probability
   */
  forward(observations) {
    const T = observations.length;
    const obsIndices = this._observationsToIndices(observations);

    // Initialize forward probabilities
    const alpha = Array(T).fill(0).map(() => Array(this.n_states).fill(0));

    // Base case: t = 0
    for (let i = 0; i < this.n_states; i++) {
      alpha[0][i] = this.pi[i] * this.B.get(i, obsIndices[0]);
    }

    // Recursive case: t = 1 to T-1
    for (let t = 1; t < T; t++) {
      for (let j = 0; j < this.n_states; j++) {
        let sum = 0;
        for (let i = 0; i < this.n_states; i++) {
          sum += alpha[t - 1][i] * this.A.get(i, j);
        }
        alpha[t][j] = sum * this.B.get(j, obsIndices[t]);
      }
    }

    // Total probability
    const probability = alpha[T - 1].reduce((sum, p) => sum + p, 0);

    return { alpha, probability };
  }

  /**
   * Backward algorithm
   * @param {Array} observations - Sequence of observations
   * @returns {number[][]} Backward probabilities
   */
  backward(observations) {
    const T = observations.length;
    const obsIndices = this._observationsToIndices(observations);

    // Initialize backward probabilities
    const beta = Array(T).fill(0).map(() => Array(this.n_states).fill(0));

    // Base case: t = T-1
    for (let i = 0; i < this.n_states; i++) {
      beta[T - 1][i] = 1;
    }

    // Recursive case: t = T-2 to 0
    for (let t = T - 2; t >= 0; t--) {
      for (let i = 0; i < this.n_states; i++) {
        let sum = 0;
        for (let j = 0; j < this.n_states; j++) {
          sum += this.A.get(i, j) * this.B.get(j, obsIndices[t + 1]) * beta[t + 1][j];
        }
        beta[t][i] = sum;
      }
    }

    return beta;
  }

  /**
   * Viterbi algorithm - find most likely state sequence
   * @param {Array} observations - Sequence of observations
   * @param {boolean} returnIndices - Return state indices instead of names
   * @returns {Object} Object containing most likely state sequence and its probability
   */
  viterbi(observations, returnIndices = false) {
    const T = observations.length;
    const obsIndices = this._observationsToIndices(observations);

    // Initialize Viterbi variables
    const delta = Array(T).fill(0).map(() => Array(this.n_states).fill(0));
    const psi = Array(T).fill(0).map(() => Array(this.n_states).fill(0));

    // Base case: t = 0
    for (let i = 0; i < this.n_states; i++) {
      delta[0][i] = this.pi[i] * this.B.get(i, obsIndices[0]);
      psi[0][i] = 0;
    }

    // Recursive case: t = 1 to T-1
    for (let t = 1; t < T; t++) {
      for (let j = 0; j < this.n_states; j++) {
        let maxProb = -Infinity;
        let maxState = 0;

        for (let i = 0; i < this.n_states; i++) {
          const prob = delta[t - 1][i] * this.A.get(i, j);
          if (prob > maxProb) {
            maxProb = prob;
            maxState = i;
          }
        }

        delta[t][j] = maxProb * this.B.get(j, obsIndices[t]);
        psi[t][j] = maxState;
      }
    }

    // Backtrack to find best path
    const path = Array(T);
    let maxProb = -Infinity;
    let maxState = 0;

    for (let i = 0; i < this.n_states; i++) {
      if (delta[T - 1][i] > maxProb) {
        maxProb = delta[T - 1][i];
        maxState = i;
      }
    }

    path[T - 1] = maxState;
    for (let t = T - 2; t >= 0; t--) {
      path[t] = psi[t + 1][path[t + 1]];
    }

    // Convert to state names if requested
    const statePath = returnIndices ? path : path.map(i => this.stateNames[i]);

    return {
      path: statePath,
      probability: maxProb
    };
  }

  /**
   * Forward-Backward algorithm - compute state probabilities
   * @param {Array} observations - Sequence of observations
   * @returns {number[][]} State probabilities at each time step
   */
  forwardBackward(observations) {
    const T = observations.length;

    // Run forward and backward algorithms
    const { alpha, probability } = this.forward(observations);
    const beta = this.backward(observations);

    // Compute gamma (state probabilities)
    const gamma = Array(T).fill(0).map(() => Array(this.n_states).fill(0));

    for (let t = 0; t < T; t++) {
      for (let i = 0; i < this.n_states; i++) {
        gamma[t][i] = (alpha[t][i] * beta[t][i]) / probability;
      }
    }

    return gamma;
  }

  /**
   * Baum-Welch algorithm - learn HMM parameters from observations
   * @param {Array[]} observations - Array of observation sequences
   * @param {number} maxIterations - Maximum number of iterations
   * @param {number} tolerance - Convergence tolerance
   * @returns {Object} Learned parameters
   */
  baumWelch(observations, maxIterations = 100, tolerance = 1e-6) {
    let prevLogLikelihood = -Infinity;

    for (let iter = 0; iter < maxIterations; iter++) {
      // E-step: compute expected sufficient statistics
      let totalLogLikelihood = 0;
      const piSum = Array(this.n_states).fill(0);
      const aSum = Array(this.n_states).fill(0).map(() => Array(this.n_states).fill(0));
      const bSum = Array(this.n_states).fill(0).map(() => Array(this.n_observations).fill(0));
      const aDenom = Array(this.n_states).fill(0);
      const bDenom = Array(this.n_states).fill(0);

      for (const obs of observations) {
        const obsIndices = this._observationsToIndices(obs);
        const T = obs.length;

        // Forward-backward
        const { alpha, probability } = this.forward(obs);
        const beta = this.backward(obs);
        totalLogLikelihood += Math.log(probability);

        // Compute gamma and xi
        const gamma = Array(T).fill(0).map(() => Array(this.n_states).fill(0));
        const xi = Array(T - 1).fill(0).map(() =>
          Array(this.n_states).fill(0).map(() => Array(this.n_states).fill(0))
        );

        for (let t = 0; t < T; t++) {
          for (let i = 0; i < this.n_states; i++) {
            gamma[t][i] = (alpha[t][i] * beta[t][i]) / probability;
          }
        }

        for (let t = 0; t < T - 1; t++) {
          for (let i = 0; i < this.n_states; i++) {
            for (let j = 0; j < this.n_states; j++) {
              xi[t][i][j] = (alpha[t][i] * this.A.get(i, j) *
                this.B.get(j, obsIndices[t + 1]) * beta[t + 1][j]) / probability;
            }
          }
        }

        // Accumulate statistics
        for (let i = 0; i < this.n_states; i++) {
          piSum[i] += gamma[0][i];
        }

        for (let t = 0; t < T - 1; t++) {
          for (let i = 0; i < this.n_states; i++) {
            for (let j = 0; j < this.n_states; j++) {
              aSum[i][j] += xi[t][i][j];
            }
            aDenom[i] += gamma[t][i];
          }
        }

        for (let t = 0; t < T; t++) {
          for (let i = 0; i < this.n_states; i++) {
            bSum[i][obsIndices[t]] += gamma[t][i];
            bDenom[i] += gamma[t][i];
          }
        }
      }

      // M-step: update parameters
      const numSequences = observations.length;

      // Update initial probabilities
      for (let i = 0; i < this.n_states; i++) {
        this.pi[i] = piSum[i] / numSequences;
      }

      // Update transition probabilities
      for (let i = 0; i < this.n_states; i++) {
        for (let j = 0; j < this.n_states; j++) {
          this.A.set(i, j, aSum[i][j] / (aDenom[i] + 1e-10));
        }
      }

      // Update emission probabilities
      for (let i = 0; i < this.n_states; i++) {
        for (let k = 0; k < this.n_observations; k++) {
          this.B.set(i, k, bSum[i][k] / (bDenom[i] + 1e-10));
        }
      }

      // Check convergence
      if (Math.abs(totalLogLikelihood - prevLogLikelihood) < tolerance) {
        console.log(`Converged after ${iter + 1} iterations`);
        break;
      }

      prevLogLikelihood = totalLogLikelihood;
    }

    return {
      transitionMatrix: this.A.to2DArray(),
      emissionMatrix: this.B.to2DArray(),
      initialProb: this.pi
    };
  }

  /**
   * Convert observation names to indices
   * @param {Array} observations - Array of observation names or indices
   * @returns {number[]} Array of observation indices
   */
  _observationsToIndices(observations) {
    return observations.map(o =>
      typeof o === 'number' ? o : this.observationNames.indexOf(o)
    );
  }

  /**
   * Get model parameters
   * @returns {Object} Model parameters
   */
  getParameters() {
    return {
      transitionMatrix: this.A.to2DArray(),
      emissionMatrix: this.B.to2DArray(),
      initialProb: this.pi,
      stateNames: this.stateNames,
      observationNames: this.observationNames
    };
  }
}

export default HiddenMarkovModel;
