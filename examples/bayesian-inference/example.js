/**
 * Bayesian Inference Examples
 * Demonstrates Naive Bayes and Bayesian Networks
 */

import { NaiveBayes, BayesianNetwork } from '../../src/index.js';

console.log('=== Bayesian Inference Examples ===\n');

// ============================================================================
// Example 1: Naive Bayes Classification (Iris Dataset)
// ============================================================================
console.log('1. Naive Bayes Classification');
console.log('-------------------------------');

// Sample Iris dataset (simplified)
const X_train = [
  [5.1, 3.5, 1.4, 0.2], // Setosa
  [4.9, 3.0, 1.4, 0.2], // Setosa
  [7.0, 3.2, 4.7, 1.4], // Versicolor
  [6.4, 3.2, 4.5, 1.5], // Versicolor
  [6.3, 3.3, 6.0, 2.5], // Virginica
  [5.8, 2.7, 5.1, 1.9], // Virginica
];

const y_train = [0, 0, 1, 1, 2, 2]; // 0: Setosa, 1: Versicolor, 2: Virginica

// Create and train model
const nb = new NaiveBayes();
nb.fit(X_train, y_train);

// Test predictions
const X_test = [
  [5.0, 3.6, 1.4, 0.2], // Should be Setosa (0)
  [6.5, 3.0, 4.6, 1.5], // Should be Versicolor (1)
  [6.0, 3.0, 5.5, 2.0], // Should be Virginica (2)
];

const predictions = nb.predict(X_test);
console.log('Predictions:', predictions);

const probabilities = nb.predictProba(X_test);
console.log('Probabilities:');
probabilities.forEach((prob, i) => {
  console.log(`  Sample ${i}:`, prob);
});

console.log('\n');

// ============================================================================
// Example 2: Bayesian Network (Sprinkler Example)
// ============================================================================
console.log('2. Bayesian Network - Classic Sprinkler Example');
console.log('------------------------------------------------');

/*
Network structure:
    Rain
    /  \
   /    \
Sprinkler  GrassWet

Rain affects both Sprinkler and GrassWet
Sprinkler affects GrassWet
*/

const bn = new BayesianNetwork();

// Add nodes
bn.addNode('Rain', ['yes', 'no']);
bn.addNode('Sprinkler', ['yes', 'no']);
bn.addNode('GrassWet', ['yes', 'no']);

// Add edges
bn.addEdge('Rain', 'Sprinkler');
bn.addEdge('Rain', 'GrassWet');
bn.addEdge('Sprinkler', 'GrassWet');

// Set CPTs (Conditional Probability Tables)

// P(Rain) - Prior
bn.setCPT('Rain', {
  'yes': 0.2,
  'no': 0.8
});

// P(Sprinkler | Rain)
bn.setCPT('Sprinkler', {
  'Rain=yes': { 'yes': 0.01, 'no': 0.99 }, // Less likely to use sprinkler when raining
  'Rain=no': { 'yes': 0.4, 'no': 0.6 }     // More likely when not raining
});

// P(GrassWet | Rain, Sprinkler)
bn.setCPT('GrassWet', {
  'Rain=yes,Sprinkler=yes': { 'yes': 0.99, 'no': 0.01 },
  'Rain=yes,Sprinkler=no': { 'yes': 0.8, 'no': 0.2 },
  'Rain=no,Sprinkler=yes': { 'yes': 0.9, 'no': 0.1 },
  'Rain=no,Sprinkler=no': { 'yes': 0.0, 'no': 1.0 }
});

// Query: What's the probability of rain given grass is wet?
console.log('Query: P(Rain | GrassWet=yes)');
const rainGivenWet = bn.inference('Rain', { 'GrassWet': 'yes' });
console.log('Result:', rainGivenWet);

console.log('\nQuery: P(Sprinkler | GrassWet=yes)');
const sprinklerGivenWet = bn.inference('Sprinkler', { 'GrassWet': 'yes' });
console.log('Result:', sprinklerGivenWet);

// Sample from the network
console.log('\nSampling from the network (5 samples):');
const samples = bn.sample({}, 5);
samples.forEach((sample, i) => {
  console.log(`  Sample ${i + 1}:`, sample);
});

console.log('\n');

// ============================================================================
// Example 3: Medical Diagnosis with Bayesian Network
// ============================================================================
console.log('3. Medical Diagnosis Bayesian Network');
console.log('---------------------------------------');

const medicalBN = new BayesianNetwork();

// Add nodes
medicalBN.addNode('Disease', ['present', 'absent']);
medicalBN.addNode('Symptom1', ['yes', 'no']);
medicalBN.addNode('Symptom2', ['yes', 'no']);

// Add edges: Disease causes symptoms
medicalBN.addEdge('Disease', 'Symptom1');
medicalBN.addEdge('Disease', 'Symptom2');

// Set CPTs

// P(Disease) - Prior (5% of population has disease)
medicalBN.setCPT('Disease', {
  'present': 0.05,
  'absent': 0.95
});

// P(Symptom1 | Disease)
medicalBN.setCPT('Symptom1', {
  'Disease=present': { 'yes': 0.9, 'no': 0.1 }, // 90% sensitivity
  'Disease=absent': { 'yes': 0.1, 'no': 0.9 }   // 10% false positive
});

// P(Symptom2 | Disease)
medicalBN.setCPT('Symptom2', {
  'Disease=present': { 'yes': 0.8, 'no': 0.2 }, // 80% sensitivity
  'Disease=absent': { 'yes': 0.05, 'no': 0.95 } // 5% false positive
});

// Diagnosis queries
console.log('Prior probability of disease:', medicalBN.inference('Disease', {}));

console.log('\nP(Disease | Symptom1=yes):');
console.log(medicalBN.inference('Disease', { 'Symptom1': 'yes' }));

console.log('\nP(Disease | Symptom1=yes, Symptom2=yes):');
console.log(medicalBN.inference('Disease', { 'Symptom1': 'yes', 'Symptom2': 'yes' }));

console.log('\nP(Disease | Symptom1=no, Symptom2=no):');
console.log(medicalBN.inference('Disease', { 'Symptom1': 'no', 'Symptom2': 'no' }));

console.log('\n=== Examples Complete ===');
