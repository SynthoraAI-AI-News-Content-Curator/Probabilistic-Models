/**
 * Hidden Markov Model Examples
 * Demonstrates HMMs for sequence modeling and pattern recognition
 */

import { HiddenMarkovModel } from '../../src/index.js';

console.log('=== Hidden Markov Model Examples ===\n');

// ============================================================================
// Example 1: Weather Prediction (Dishonest Casino)
// ============================================================================
console.log('1. Dishonest Casino Problem');
console.log('-----------------------------');

/*
A casino has two dice:
- Fair die: equal probability (1/6) for each face
- Loaded die: P(6) = 0.5, others = 0.1

The casino switches between dice according to a hidden Markov model
Hidden states: Fair, Loaded
Observations: Die rolls (1-6)
*/

const casinoStates = ['Fair', 'Loaded'];
const casinoObs = ['1', '2', '3', '4', '5', '6'];

// Transition matrix: [Fair, Loaded]
const casinoTransition = [
  [0.95, 0.05], // Fair -> [Fair, Loaded]
  [0.10, 0.90]  // Loaded -> [Fair, Loaded]
];

// Emission matrix: P(observation | state)
const casinoEmission = [
  [1/6, 1/6, 1/6, 1/6, 1/6, 1/6], // Fair die: uniform
  [0.1, 0.1, 0.1, 0.1, 0.1, 0.5]  // Loaded die: biased towards 6
];

const casinoInitial = [0.5, 0.5]; // Start with equal probability

const casinoHMM = new HiddenMarkovModel(
  casinoTransition,
  casinoEmission,
  casinoInitial,
  casinoStates,
  casinoObs
);

// Generate a sequence
console.log('Generating a sequence of 20 dice rolls:');
const { states: hiddenStates, observations: rolls } = casinoHMM.generate(20);
console.log('Rolls:', rolls.join(' '));
console.log('Actual hidden states:', hiddenStates.join(' '));

// Infer hidden states using Viterbi
const observedRolls = ['6', '6', '5', '6', '1', '2', '3', '6', '6', '6'];
console.log('\nObserved sequence:', observedRolls.join(' '));

const { path: inferredPath, probability } = casinoHMM.viterbi(observedRolls);
console.log('Inferred hidden states:', inferredPath.join(' '));
console.log(`Sequence probability: ${probability.toExponential(4)}`);

// Forward algorithm - total probability
const { probability: totalProb } = casinoHMM.forward(observedRolls);
console.log(`Total probability of sequence: ${totalProb.toExponential(4)}`);

console.log('\n');

// ============================================================================
// Example 2: Speech Recognition (Simple Phoneme Model)
// ============================================================================
console.log('2. Simple Speech Recognition');
console.log('-----------------------------');

// Simplified phoneme recognition
const phonemeStates = ['/a/', '/i/', '/u/'];
const acousticObs = ['low', 'mid', 'high']; // Simplified acoustic features

// Transition probabilities between phonemes
const phonemeTransition = [
  [0.6, 0.3, 0.1], // /a/ -> [/a/, /i/, /u/]
  [0.2, 0.6, 0.2], // /i/ -> [/a/, /i/, /u/]
  [0.1, 0.3, 0.6]  // /u/ -> [/a/, /i/, /u/]
];

// Emission probabilities: P(acoustic feature | phoneme)
const phonemeEmission = [
  [0.7, 0.2, 0.1], // /a/ -> [low, mid, high]
  [0.1, 0.7, 0.2], // /i/ -> [low, mid, high]
  [0.1, 0.2, 0.7]  // /u/ -> [low, mid, high]
];

const phonemeInitial = [0.5, 0.3, 0.2];

const speechHMM = new HiddenMarkovModel(
  phonemeTransition,
  phonemeEmission,
  phonemeInitial,
  phonemeStates,
  acousticObs
);

// Recognize phoneme sequence from acoustic features
const acousticSequence = ['low', 'low', 'mid', 'mid', 'high', 'high'];
console.log('Acoustic features:', acousticSequence.join(' '));

const { path: phonemes } = speechHMM.viterbi(acousticSequence);
console.log('Recognized phonemes:', phonemes.join(' '));

// State probabilities at each time step
const gamma = speechHMM.forwardBackward(acousticSequence);
console.log('\nState probabilities at each time step:');
gamma.forEach((probs, t) => {
  const maxProb = Math.max(...probs);
  const maxState = probs.indexOf(maxProb);
  console.log(`  t=${t}: ${phonemeStates[maxState]} (${(maxProb * 100).toFixed(1)}%)`);
});

console.log('\n');

// ============================================================================
// Example 3: Part-of-Speech Tagging
// ============================================================================
console.log('3. Part-of-Speech Tagging');
console.log('--------------------------');

const posStates = ['NOUN', 'VERB', 'ADJ'];
const words = ['dog', 'runs', 'fast', 'cat', 'sleeps', 'happy'];

// Transition probabilities between POS tags
const posTransition = [
  [0.4, 0.4, 0.2], // NOUN -> [NOUN, VERB, ADJ]
  [0.5, 0.2, 0.3], // VERB -> [NOUN, VERB, ADJ]
  [0.6, 0.3, 0.1]  // ADJ -> [NOUN, VERB, ADJ]
];

// Emission probabilities: P(word | POS)
const posEmission = [
  [0.4, 0.05, 0.05, 0.4, 0.05, 0.05], // NOUN -> words
  [0.05, 0.4, 0.05, 0.05, 0.4, 0.05], // VERB -> words
  [0.05, 0.05, 0.4, 0.05, 0.05, 0.4]  // ADJ -> words
];

const posInitial = [0.6, 0.3, 0.1]; // Sentences often start with nouns

const posHMM = new HiddenMarkovModel(
  posTransition,
  posEmission,
  posInitial,
  posStates,
  words
);

// Tag a sentence
const sentence = ['dog', 'runs', 'fast'];
console.log('Sentence:', sentence.join(' '));

const { path: tags } = posHMM.viterbi(sentence);
console.log('POS tags:', tags.join(' '));

console.log('\n');

// ============================================================================
// Example 4: Gene Finding (DNA Sequence Analysis)
// ============================================================================
console.log('4. Gene Finding in DNA');
console.log('----------------------');

// States: Coding (gene), Non-coding (intergenic)
const geneStates = ['Coding', 'Non-coding'];
const nucleotides = ['A', 'C', 'G', 'T'];

// Transition probabilities
const geneTransition = [
  [0.95, 0.05], // Coding -> [Coding, Non-coding]
  [0.05, 0.95]  // Non-coding -> [Coding, Non-coding]
];

// Emission probabilities (different nucleotide distributions in coding vs non-coding)
const geneEmission = [
  [0.25, 0.25, 0.25, 0.25], // Coding: uniform distribution
  [0.4, 0.1, 0.1, 0.4]      // Non-coding: biased towards A and T
];

const geneInitial = [0.3, 0.7]; // More likely to start in non-coding region

const geneHMM = new HiddenMarkovModel(
  geneTransition,
  geneEmission,
  geneInitial,
  geneStates,
  nucleotides
);

// Analyze a DNA sequence
const dnaSequence = ['A', 'T', 'A', 'T', 'G', 'C', 'G', 'C', 'G', 'C', 'A', 'T', 'A', 'T'];
console.log('DNA sequence:', dnaSequence.join(''));

const { path: regions } = geneHMM.viterbi(dnaSequence);
console.log('Predicted regions:', regions.join(' '));

// Find coding regions
const codingRegions = [];
let start = null;

regions.forEach((region, i) => {
  if (region === 'Coding' && start === null) {
    start = i;
  } else if (region === 'Non-coding' && start !== null) {
    codingRegions.push([start, i - 1]);
    start = null;
  }
});

if (start !== null) {
  codingRegions.push([start, regions.length - 1]);
}

console.log('Predicted coding regions:');
codingRegions.forEach(([s, e]) => {
  console.log(`  Position ${s}-${e}: ${dnaSequence.slice(s, e + 1).join('')}`);
});

console.log('\n');

// ============================================================================
// Example 5: Baum-Welch Learning
// ============================================================================
console.log('5. HMM Parameter Learning (Baum-Welch)');
console.log('---------------------------------------');

// Create an HMM with random initial parameters
const learningTransition = [
  [0.5, 0.5],
  [0.5, 0.5]
];

const learningEmission = [
  [0.5, 0.5],
  [0.5, 0.5]
];

const learningInitial = [0.5, 0.5];

const learningHMM = new HiddenMarkovModel(
  learningTransition,
  learningEmission,
  learningInitial,
  ['S1', 'S2'],
  ['O1', 'O2']
);

// Training sequences
const trainingSequences = [
  ['O1', 'O1', 'O2', 'O2'],
  ['O1', 'O2', 'O1', 'O2'],
  ['O2', 'O2', 'O1', 'O1'],
  ['O1', 'O1', 'O1', 'O2']
];

console.log('Training HMM on observation sequences...');
console.log('Training sequences:', trainingSequences.map(seq => seq.join('')).join(', '));

const learnedParams = learningHMM.baumWelch(trainingSequences, 50);

console.log('\nLearned parameters:');
console.log('Transition matrix:');
learnedParams.transitionMatrix.forEach((row, i) => {
  console.log(`  S${i + 1}: [${row.map(p => p.toFixed(3)).join(', ')}]`);
});

console.log('Emission matrix:');
learnedParams.emissionMatrix.forEach((row, i) => {
  console.log(`  S${i + 1}: [${row.map(p => p.toFixed(3)).join(', ')}]`);
});

console.log('Initial probabilities:', learnedParams.initialProb.map(p => p.toFixed(3)));

console.log('\n=== Examples Complete ===');
