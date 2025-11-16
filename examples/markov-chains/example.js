/**
 * Markov Chain Examples
 * Demonstrates Markov Chains and MCMC sampling
 */

import { MarkovChain, MetropolisHastings } from '../../src/index.js';

console.log('=== Markov Chain Examples ===\n');

// ============================================================================
// Example 1: Weather Model
// ============================================================================
console.log('1. Weather Markov Chain');
console.log('------------------------');

// States: Sunny, Rainy, Cloudy
const weatherStates = ['Sunny', 'Rainy', 'Cloudy'];

// Transition matrix
const weatherTransition = [
  [0.7, 0.2, 0.1], // From Sunny to [Sunny, Rainy, Cloudy]
  [0.3, 0.4, 0.3], // From Rainy to [Sunny, Rainy, Cloudy]
  [0.4, 0.3, 0.3]  // From Cloudy to [Sunny, Rainy, Cloudy]
];

const weatherChain = new MarkovChain(weatherTransition, weatherStates);

// Generate weather sequence
console.log('Generated 10-day weather forecast:');
const forecast = weatherChain.generate(10);
console.log(forecast.join(' -> '));

// Calculate stationary distribution
const stationary = weatherChain.stationaryDistribution();
console.log('\nLong-term weather probabilities:');
weatherStates.forEach((state, i) => {
  console.log(`  ${state}: ${(stationary[i] * 100).toFixed(2)}%`);
});

// Probability of a specific sequence
const sequence = ['Sunny', 'Sunny', 'Rainy', 'Cloudy'];
const prob = weatherChain.sequenceProbability(sequence);
console.log(`\nP(${sequence.join(' -> ')}): ${prob.toFixed(6)}`);

console.log('\n');

// ============================================================================
// Example 2: Random Walk
// ============================================================================
console.log('2. Random Walk on a Line');
console.log('-------------------------');

// States: positions -2, -1, 0, 1, 2
const positions = ['-2', '-1', '0', '1', '2'];

// Random walk: can move left or right with equal probability
// Reflecting boundaries at -2 and 2
const walkTransition = [
  [0.5, 0.5, 0.0, 0.0, 0.0], // From -2: stay or move right
  [0.5, 0.0, 0.5, 0.0, 0.0], // From -1: left or right
  [0.0, 0.5, 0.0, 0.5, 0.0], // From 0: left or right
  [0.0, 0.0, 0.5, 0.0, 0.5], // From 1: left or right
  [0.0, 0.0, 0.0, 0.5, 0.5]  // From 2: stay or move left
];

const randomWalk = new MarkovChain(walkTransition, positions);

// Generate random walk
console.log('Random walk (20 steps starting from position 0):');
const initialDist = [0, 0, 1, 0, 0]; // Start at position 0
const walk = randomWalk.generate(20, initialDist);
console.log(walk.join(' -> '));

// Stationary distribution
const walkStationary = randomWalk.stationaryDistribution();
console.log('\nStationary distribution:');
positions.forEach((pos, i) => {
  console.log(`  Position ${pos}: ${(walkStationary[i] * 100).toFixed(2)}%`);
});

console.log('\n');

// ============================================================================
// Example 3: PageRank-style Application
// ============================================================================
console.log('3. PageRank-style Web Link Graph');
console.log('----------------------------------');

// Simple web graph with 4 pages
const pages = ['Page A', 'Page B', 'Page C', 'Page D'];

// Transition matrix (representing link probabilities)
const linkTransition = [
  [0.0, 0.5, 0.5, 0.0], // Page A links to B and C
  [1/3, 0.0, 1/3, 1/3], // Page B links to A, C, and D
  [0.0, 0.0, 0.0, 1.0], // Page C links to D
  [0.0, 1.0, 0.0, 0.0]  // Page D links to B
];

const pageRank = new MarkovChain(linkTransition, pages);

// Calculate PageRank (stationary distribution)
const ranks = pageRank.stationaryDistribution();
console.log('PageRank scores:');
const rankedPages = pages.map((page, i) => ({ page, rank: ranks[i] }))
  .sort((a, b) => b.rank - a.rank);

rankedPages.forEach((item, i) => {
  console.log(`  ${i + 1}. ${item.page}: ${(item.rank * 100).toFixed(2)}%`);
});

console.log('\n');

// ============================================================================
// Example 4: MCMC Sampling - Normal Distribution
// ============================================================================
console.log('4. MCMC Sampling (Metropolis-Hastings)');
console.log('---------------------------------------');

// Target: Standard normal distribution
const targetLogPDF = (x) => {
  const mean = 0;
  const std = 1;
  return -0.5 * Math.log(2 * Math.PI * std ** 2) - ((x[0] - mean) ** 2) / (2 * std ** 2);
};

const mh = new MetropolisHastings(targetLogPDF, null, 1);

// Sample
console.log('Sampling from N(0,1) using Metropolis-Hastings...');
const { samples, acceptanceRate } = mh.sample(1000, [0], 500, 1);

// Calculate sample statistics
const sampleValues = samples.map(s => s[0]);
const mean = sampleValues.reduce((sum, x) => sum + x, 0) / sampleValues.length;
const variance = sampleValues.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (sampleValues.length - 1);

console.log(`Number of samples: ${samples.length}`);
console.log(`Acceptance rate: ${(acceptanceRate * 100).toFixed(2)}%`);
console.log(`Sample mean: ${mean.toFixed(4)} (expected: 0.0)`);
console.log(`Sample variance: ${variance.toFixed(4)} (expected: 1.0)`);

// Show first few samples
console.log('\nFirst 10 samples:', sampleValues.slice(0, 10).map(x => x.toFixed(4)));

console.log('\n');

// ============================================================================
// Example 5: MCMC - 2D Gaussian
// ============================================================================
console.log('5. MCMC Sampling - Bivariate Normal');
console.log('------------------------------------');

// Target: Bivariate normal with correlation
const mu = [0, 0];
const rho = 0.7; // Correlation
const sigma1 = 1.0;
const sigma2 = 1.5;

const bivariateLogPDF = (x) => {
  const z1 = (x[0] - mu[0]) / sigma1;
  const z2 = (x[1] - mu[1]) / sigma2;
  const exponent = -0.5 / (1 - rho ** 2) * (z1 ** 2 - 2 * rho * z1 * z2 + z2 ** 2);
  const normalizer = -Math.log(2 * Math.PI * sigma1 * sigma2 * Math.sqrt(1 - rho ** 2));
  return normalizer + exponent;
};

const mh2d = new MetropolisHastings(bivariateLogPDF, null, 2);

console.log('Sampling from bivariate normal...');
const result2d = mh2d.sample(2000, [0, 0], 1000, 1);

// Calculate sample statistics
const x1_samples = result2d.samples.map(s => s[0]);
const x2_samples = result2d.samples.map(s => s[1]);

const mean1 = x1_samples.reduce((sum, x) => sum + x, 0) / x1_samples.length;
const mean2 = x2_samples.reduce((sum, x) => sum + x, 0) / x2_samples.length;

const var1 = x1_samples.reduce((sum, x) => sum + (x - mean1) ** 2, 0) / (x1_samples.length - 1);
const var2 = x2_samples.reduce((sum, x) => sum + (x - mean2) ** 2, 0) / (x2_samples.length - 1);

const covariance = x1_samples.reduce((sum, x, i) =>
  sum + (x - mean1) * (x2_samples[i] - mean2), 0) / (x1_samples.length - 1);
const correlation = covariance / Math.sqrt(var1 * var2);

console.log(`Acceptance rate: ${(result2d.acceptanceRate * 100).toFixed(2)}%`);
console.log(`Sample means: [${mean1.toFixed(4)}, ${mean2.toFixed(4)}] (expected: [0, 0])`);
console.log(`Sample std devs: [${Math.sqrt(var1).toFixed(4)}, ${Math.sqrt(var2).toFixed(4)}] (expected: [1.0, 1.5])`);
console.log(`Sample correlation: ${correlation.toFixed(4)} (expected: 0.7)`);

console.log('\n=== Examples Complete ===');
