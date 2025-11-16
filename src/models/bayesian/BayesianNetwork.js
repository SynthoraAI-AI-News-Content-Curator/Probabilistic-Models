/**
 * Bayesian Network
 * Implements a simple Bayesian Network with conditional probability tables
 */

import { validateProbabilityDistribution, validateProbability } from '../../utils/validation.js';
import { categoricalSample } from '../../utils/statistics.js';

export class BayesianNetwork {
  constructor() {
    this.nodes = new Map();
    this.edges = new Map(); // parent -> [children]
    this.reverseEdges = new Map(); // child -> [parents]
    this.cpts = new Map(); // Conditional Probability Tables
  }

  /**
   * Add a node to the network
   * @param {string} name - Node name
   * @param {string[]} states - Possible states for this node
   */
  addNode(name, states) {
    if (this.nodes.has(name)) {
      throw new Error(`Node ${name} already exists`);
    }

    this.nodes.set(name, { states });
    this.edges.set(name, []);
    this.reverseEdges.set(name, []);
  }

  /**
   * Add a directed edge from parent to child
   * @param {string} parent - Parent node name
   * @param {string} child - Child node name
   */
  addEdge(parent, child) {
    if (!this.nodes.has(parent)) {
      throw new Error(`Parent node ${parent} does not exist`);
    }
    if (!this.nodes.has(child)) {
      throw new Error(`Child node ${child} does not exist`);
    }

    // Check for cycles
    if (this.hasPath(child, parent)) {
      throw new Error(`Adding edge ${parent}->${child} would create a cycle`);
    }

    this.edges.get(parent).push(child);
    this.reverseEdges.get(child).push(parent);
  }

  /**
   * Set conditional probability table for a node
   * @param {string} node - Node name
   * @param {Object} cpt - Conditional probability table
   */
  setCPT(node, cpt) {
    if (!this.nodes.has(node)) {
      throw new Error(`Node ${node} does not exist`);
    }

    const parents = this.reverseEdges.get(node);
    const nodeStates = this.nodes.get(node).states;

    if (parents.length === 0) {
      // Prior probability (no parents)
      validateProbabilityDistribution(Object.values(cpt), `CPT for ${node}`);

      if (Object.keys(cpt).length !== nodeStates.length) {
        throw new Error(`CPT must have entry for each state of ${node}`);
      }
    } else {
      // Conditional probability
      // CPT format: { "parent1=state1,parent2=state2": { "state1": p1, "state2": p2 } }
      for (const [condition, probs] of Object.entries(cpt)) {
        validateProbabilityDistribution(Object.values(probs), `CPT for ${node} given ${condition}`);
      }
    }

    this.cpts.set(node, cpt);
  }

  /**
   * Get probability of a node given evidence
   * @param {string} node - Node name
   * @param {string} state - Node state
   * @param {Object} evidence - Evidence (parent assignments)
   * @returns {number} Probability
   */
  getProb(node, state, evidence = {}) {
    if (!this.cpts.has(node)) {
      throw new Error(`CPT not set for node ${node}`);
    }

    const cpt = this.cpts.get(node);
    const parents = this.reverseEdges.get(node);

    if (parents.length === 0) {
      // No parents - use prior
      return cpt[state] || 0;
    }

    // Build condition string from parent values
    const condition = parents
      .map(p => `${p}=${evidence[p]}`)
      .join(',');

    if (!cpt[condition]) {
      throw new Error(`No CPT entry for condition: ${condition}`);
    }

    return cpt[condition][state] || 0;
  }

  /**
   * Sample from the network
   * @param {Object} evidence - Fixed evidence
   * @param {number} nSamples - Number of samples to generate
   * @returns {Object[]} Array of samples
   */
  sample(evidence = {}, nSamples = 1) {
    const samples = [];
    const order = this.topologicalSort();

    for (let i = 0; i < nSamples; i++) {
      const sample = { ...evidence };

      for (const node of order) {
        if (sample[node] !== undefined) {
          continue; // Already set by evidence
        }

        // Get probability distribution for this node
        const cpt = this.cpts.get(node);
        const parents = this.reverseEdges.get(node);
        const states = this.nodes.get(node).states;

        let probs;
        if (parents.length === 0) {
          // Prior distribution
          probs = states.map(s => cpt[s]);
        } else {
          // Conditional distribution
          const condition = parents
            .map(p => `${p}=${sample[p]}`)
            .join(',');
          probs = states.map(s => cpt[condition][s]);
        }

        // Sample a state
        const stateIdx = categoricalSample(probs);
        sample[node] = states[stateIdx];
      }

      samples.push(sample);
    }

    return nSamples === 1 ? samples[0] : samples;
  }

  /**
   * Perform exact inference using enumeration
   * @param {string} queryNode - Node to query
   * @param {Object} evidence - Observed evidence
   * @returns {Object} Probability distribution over query node states
   */
  inference(queryNode, evidence = {}) {
    if (!this.nodes.has(queryNode)) {
      throw new Error(`Node ${queryNode} does not exist`);
    }

    const queryStates = this.nodes.get(queryNode).states;
    const hiddenVars = Array.from(this.nodes.keys())
      .filter(n => n !== queryNode && !evidence.hasOwnProperty(n));

    const probs = {};

    // Calculate unnormalized probabilities for each query state
    for (const queryState of queryStates) {
      const assignment = { ...evidence, [queryNode]: queryState };
      probs[queryState] = this.enumerate(hiddenVars, assignment);
    }

    // Normalize
    const total = Object.values(probs).reduce((sum, p) => sum + p, 0);
    for (const state in probs) {
      probs[state] /= total;
    }

    return probs;
  }

  /**
   * Enumerate all assignments to hidden variables
   * @param {string[]} vars - Hidden variables
   * @param {Object} assignment - Current assignment
   * @returns {number} Sum of probabilities
   */
  enumerate(vars, assignment) {
    if (vars.length === 0) {
      // Base case: calculate probability of full assignment
      return this.jointProbability(assignment);
    }

    const [first, ...rest] = vars;
    const states = this.nodes.get(first).states;
    let sum = 0;

    for (const state of states) {
      sum += this.enumerate(rest, { ...assignment, [first]: state });
    }

    return sum;
  }

  /**
   * Calculate joint probability of an assignment
   * @param {Object} assignment - Variable assignments
   * @returns {number} Joint probability
   */
  jointProbability(assignment) {
    let prob = 1;

    for (const [node, state] of Object.entries(assignment)) {
      prob *= this.getProb(node, state, assignment);
    }

    return prob;
  }

  /**
   * Topological sort of the network
   * @returns {string[]} Nodes in topological order
   */
  topologicalSort() {
    const visited = new Set();
    const result = [];

    const visit = (node) => {
      if (visited.has(node)) return;
      visited.add(node);

      for (const child of this.edges.get(node)) {
        visit(child);
      }

      result.unshift(node);
    };

    for (const node of this.nodes.keys()) {
      visit(node);
    }

    return result;
  }

  /**
   * Check if there's a path from start to end
   * @param {string} start - Start node
   * @param {string} end - End node
   * @returns {boolean} True if path exists
   */
  hasPath(start, end) {
    if (start === end) return true;

    const visited = new Set();
    const queue = [start];

    while (queue.length > 0) {
      const node = queue.shift();
      if (visited.has(node)) continue;
      visited.add(node);

      for (const child of this.edges.get(node)) {
        if (child === end) return true;
        queue.push(child);
      }
    }

    return false;
  }

  /**
   * Get network structure
   * @returns {Object} Network structure
   */
  getStructure() {
    return {
      nodes: Array.from(this.nodes.entries()).map(([name, data]) => ({ name, ...data })),
      edges: Array.from(this.edges.entries())
        .flatMap(([parent, children]) => children.map(child => ({ parent, child }))),
      cpts: Object.fromEntries(this.cpts)
    };
  }
}

export default BayesianNetwork;
