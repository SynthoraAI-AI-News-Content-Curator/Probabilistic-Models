/**
 * Markov Chain
 * Implements discrete-time Markov chains with transition matrices
 */

import { Matrix } from 'ml-matrix';
import { normalizeRows, multiply } from '../../utils/matrix.js';
import { validateStochasticMatrix, validateProbabilityDistribution } from '../../utils/validation.js';
import { categoricalSample } from '../../utils/statistics.js';

export class MarkovChain {
  /**
   * Create a Markov Chain
   * @param {number[][]} transitionMatrix - Transition probability matrix
   * @param {string[]} states - State names (optional)
   */
  constructor(transitionMatrix, states = null) {
    validateStochasticMatrix(transitionMatrix, 'transitionMatrix');

    this.transitionMatrix = new Matrix(transitionMatrix);
    this.n_states = transitionMatrix.length;
    this.states = states || Array.from({ length: this.n_states }, (_, i) => `S${i}`);

    if (this.states.length !== this.n_states) {
      throw new Error('Number of state names must match matrix dimension');
    }
  }

  /**
   * Generate a sequence from the Markov chain
   * @param {number} length - Length of sequence
   * @param {number[]} initialDist - Initial state distribution
   * @param {boolean} returnIndices - Return state indices instead of names
   * @returns {Array} Generated sequence
   */
  generate(length, initialDist = null, returnIndices = false) {
    if (length <= 0) {
      throw new Error('Sequence length must be positive');
    }

    // Default to uniform distribution
    if (initialDist === null) {
      initialDist = Array(this.n_states).fill(1 / this.n_states);
    }

    validateProbabilityDistribution(initialDist, 'initialDist');

    const sequence = [];
    let currentState = categoricalSample(initialDist);

    for (let i = 0; i < length; i++) {
      sequence.push(returnIndices ? currentState : this.states[currentState]);

      // Sample next state
      const transitionProbs = this.transitionMatrix.getRow(currentState);
      currentState = categoricalSample(transitionProbs);
    }

    return sequence;
  }

  /**
   * Calculate the probability of a sequence
   * @param {Array} sequence - Sequence of states (names or indices)
   * @param {number[]} initialDist - Initial state distribution
   * @returns {number} Probability of the sequence
   */
  sequenceProbability(sequence, initialDist = null) {
    if (sequence.length === 0) {
      return 1;
    }

    // Convert state names to indices if necessary
    const indices = sequence.map(s =>
      typeof s === 'number' ? s : this.states.indexOf(s)
    );

    // Default to uniform distribution
    if (initialDist === null) {
      initialDist = Array(this.n_states).fill(1 / this.n_states);
    }

    // Start with initial state probability
    let prob = initialDist[indices[0]];

    // Multiply by transition probabilities
    for (let i = 1; i < indices.length; i++) {
      prob *= this.transitionMatrix.get(indices[i - 1], indices[i]);
    }

    return prob;
  }

  /**
   * Compute the stationary distribution
   * @param {number} maxIterations - Maximum number of iterations
   * @param {number} tolerance - Convergence tolerance
   * @returns {number[]} Stationary distribution
   */
  stationaryDistribution(maxIterations = 1000, tolerance = 1e-10) {
    // Start with uniform distribution
    let dist = Array(this.n_states).fill(1 / this.n_states);

    for (let iter = 0; iter < maxIterations; iter++) {
      // Compute next distribution: dist * P
      const newDist = Array(this.n_states).fill(0);

      for (let j = 0; j < this.n_states; j++) {
        for (let i = 0; i < this.n_states; i++) {
          newDist[j] += dist[i] * this.transitionMatrix.get(i, j);
        }
      }

      // Check for convergence
      const maxDiff = Math.max(...dist.map((p, i) => Math.abs(p - newDist[i])));
      if (maxDiff < tolerance) {
        return newDist;
      }

      dist = newDist;
    }

    console.warn('Stationary distribution did not converge');
    return dist;
  }

  /**
   * Get n-step transition matrix
   * @param {number} n - Number of steps
   * @returns {number[][]} n-step transition matrix
   */
  nStepTransition(n) {
    if (n <= 0) {
      throw new Error('Number of steps must be positive');
    }

    let result = this.transitionMatrix;

    for (let i = 1; i < n; i++) {
      result = result.mmul(this.transitionMatrix);
    }

    return result.to2DArray();
  }

  /**
   * Calculate the probability of being in state j after n steps, starting from state i
   * @param {number|string} startState - Starting state (index or name)
   * @param {number|string} endState - Ending state (index or name)
   * @param {number} n - Number of steps
   * @returns {number} Probability
   */
  transitionProbability(startState, endState, n = 1) {
    const i = typeof startState === 'number' ? startState : this.states.indexOf(startState);
    const j = typeof endState === 'number' ? endState : this.states.indexOf(endState);

    if (n === 1) {
      return this.transitionMatrix.get(i, j);
    }

    const nStepMatrix = this.nStepTransition(n);
    return nStepMatrix[i][j];
  }

  /**
   * Check if the Markov chain is irreducible
   * @returns {boolean} True if irreducible
   */
  isIrreducible() {
    // A chain is irreducible if every state is accessible from every other state
    for (let i = 0; i < this.n_states; i++) {
      const reachable = this.getReachableStates(i);
      if (reachable.length !== this.n_states) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get states reachable from a given state
   * @param {number} startState - Starting state index
   * @returns {number[]} Array of reachable state indices
   */
  getReachableStates(startState) {
    const reachable = new Set([startState]);
    const queue = [startState];

    while (queue.length > 0) {
      const state = queue.shift();

      for (let j = 0; j < this.n_states; j++) {
        if (this.transitionMatrix.get(state, j) > 0 && !reachable.has(j)) {
          reachable.add(j);
          queue.push(j);
        }
      }
    }

    return Array.from(reachable).sort();
  }

  /**
   * Check if the Markov chain is aperiodic
   * @returns {boolean} True if aperiodic
   */
  isAperiodic() {
    // A state has period 1 if it has a self-loop, making the chain aperiodic
    for (let i = 0; i < this.n_states; i++) {
      if (this.transitionMatrix.get(i, i) > 0) {
        return true;
      }
    }
    return false; // Simplified check
  }

  /**
   * Simulate expected hitting time from state i to state j
   * @param {number|string} startState - Starting state
   * @param {number|string} targetState - Target state
   * @param {number} nSimulations - Number of simulations
   * @param {number} maxSteps - Maximum steps per simulation
   * @returns {number} Average hitting time
   */
  hittingTime(startState, targetState, nSimulations = 1000, maxSteps = 10000) {
    const start = typeof startState === 'number' ? startState : this.states.indexOf(startState);
    const target = typeof targetState === 'number' ? targetState : this.states.indexOf(targetState);

    let totalSteps = 0;

    for (let sim = 0; sim < nSimulations; sim++) {
      let currentState = start;
      let steps = 0;

      while (currentState !== target && steps < maxSteps) {
        const transitionProbs = this.transitionMatrix.getRow(currentState);
        currentState = categoricalSample(transitionProbs);
        steps++;
      }

      if (steps < maxSteps) {
        totalSteps += steps;
      } else {
        console.warn(`Simulation ${sim} did not reach target within ${maxSteps} steps`);
      }
    }

    return totalSteps / nSimulations;
  }

  /**
   * Get transition matrix as 2D array
   * @returns {number[][]} Transition matrix
   */
  getTransitionMatrix() {
    return this.transitionMatrix.to2DArray();
  }

  /**
   * Get state names
   * @returns {string[]} State names
   */
  getStates() {
    return [...this.states];
  }
}

export default MarkovChain;
