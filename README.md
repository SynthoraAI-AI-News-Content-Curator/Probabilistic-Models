# Probabilistic Models

A comprehensive JavaScript library for probabilistic modeling and statistical inference. This library provides production-ready implementations of Bayesian Networks, Hidden Markov Models, Gaussian Processes, MCMC sampling, Kalman Filters, and more.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)

## Features

### Bayesian Models
- **Naive Bayes Classifier**: Fast and efficient classification with Gaussian distributions
- **Bayesian Networks**: Directed graphical models with exact inference and sampling

### Markov Models
- **Markov Chains**: Discrete-time Markov chains with stationary distribution calculation
- **Hidden Markov Models (HMM)**: Complete HMM implementation with:
  - Forward-Backward algorithm
  - Viterbi algorithm (most likely state sequence)
  - Baum-Welch learning (parameter estimation)
- **MCMC Sampling**: Advanced sampling methods including:
  - Metropolis-Hastings algorithm
  - Gibbs sampling
  - Hamiltonian Monte Carlo (HMC)
  - Convergence diagnostics (Gelman-Rubin, effective sample size)

### Gaussian Models
- **Gaussian Processes**: Non-parametric regression with:
  - Multiple kernel functions (RBF, Matern, Periodic, etc.)
  - Hyperparameter optimization
  - Uncertainty quantification
- **Kalman Filters**: Optimal state estimation including:
  - Standard Kalman Filter
  - Extended Kalman Filter (EKF) for nonlinear systems
  - Rauch-Tung-Striebel (RTS) smoother

### Utilities
- **Matrix Operations**: Comprehensive matrix utilities
- **Statistical Functions**: Probability distributions, moments, and sampling
- **Validation**: Input validation and error checking

## Installation

```bash
npm install
```

## Quick Start

### Naive Bayes Classification

```javascript
import { NaiveBayes } from './src/index.js';

// Training data
const X_train = [
  [5.1, 3.5, 1.4, 0.2],
  [7.0, 3.2, 4.7, 1.4],
  [6.3, 3.3, 6.0, 2.5]
];
const y_train = [0, 1, 2]; // Classes

// Train model
const nb = new NaiveBayes();
nb.fit(X_train, y_train);

// Predict
const predictions = nb.predict([[5.0, 3.6, 1.4, 0.2]]);
console.log('Predicted class:', predictions[0]);
```

### Bayesian Network

```javascript
import { BayesianNetwork } from './src/index.js';

const bn = new BayesianNetwork();

// Define structure
bn.addNode('Rain', ['yes', 'no']);
bn.addNode('Sprinkler', ['yes', 'no']);
bn.addNode('GrassWet', ['yes', 'no']);

bn.addEdge('Rain', 'Sprinkler');
bn.addEdge('Rain', 'GrassWet');
bn.addEdge('Sprinkler', 'GrassWet');

// Set probabilities
bn.setCPT('Rain', { 'yes': 0.2, 'no': 0.8 });
bn.setCPT('Sprinkler', {
  'Rain=yes': { 'yes': 0.01, 'no': 0.99 },
  'Rain=no': { 'yes': 0.4, 'no': 0.6 }
});

// Inference
const prob = bn.inference('Rain', { 'GrassWet': 'yes' });
console.log('P(Rain | GrassWet=yes):', prob);
```

### Markov Chain

```javascript
import { MarkovChain } from './src/index.js';

// Transition matrix
const transitions = [
  [0.7, 0.2, 0.1], // Sunny -> [Sunny, Rainy, Cloudy]
  [0.3, 0.4, 0.3], // Rainy -> [Sunny, Rainy, Cloudy]
  [0.4, 0.3, 0.3]  // Cloudy -> [Sunny, Rainy, Cloudy]
];

const mc = new MarkovChain(transitions, ['Sunny', 'Rainy', 'Cloudy']);

// Generate sequence
const weather = mc.generate(7);
console.log('7-day forecast:', weather);

// Stationary distribution
const stationary = mc.stationaryDistribution();
console.log('Long-term probabilities:', stationary);
```

### Hidden Markov Model

```javascript
import { HiddenMarkovModel } from './src/index.js';

const hmm = new HiddenMarkovModel(
  [[0.7, 0.3], [0.4, 0.6]], // Transition matrix
  [[0.9, 0.1], [0.2, 0.8]], // Emission matrix
  [0.6, 0.4],                // Initial probabilities
  ['Healthy', 'Sick'],       // State names
  ['Normal', 'Fever']        // Observation names
);

// Find most likely state sequence
const observations = ['Normal', 'Fever', 'Fever'];
const { path } = hmm.viterbi(observations);
console.log('Most likely states:', path);
```

### Gaussian Process Regression

```javascript
import { GaussianProcess, Kernels } from './src/index.js';

// Training data
const X_train = [[0], [1], [2], [3], [4]];
const y_train = [0, 0.8, 0.9, 0.1, -0.8]; // sin-like function

// Create and train GP
const gp = new GaussianProcess(Kernels.RBF, 0.01);
gp.setHyperparameters(1.0, 1.0);
gp.fit(X_train, y_train);

// Predict with uncertainty
const { mean, uncertainty } = gp.predict([[0.5], [1.5], [2.5]], true);
console.log('Predictions:', mean);
console.log('Uncertainty:', uncertainty);
```

### Kalman Filter

```javascript
import { KalmanFilter } from './src/index.js';

// Constant velocity model
const dt = 1.0;
const F = [[1, dt], [0, 1]]; // State transition
const H = [[1, 0]];           // Measurement matrix
const Q = [[0.01, 0], [0, 0.01]]; // Process noise
const R = [[0.1]];            // Measurement noise

const kf = new KalmanFilter(2, 1, F, H, Q, R, [0, 1]);

// Filter measurements
const measurements = [[1.1], [2.05], [2.9], [4.2]];
const { states } = kf.batchFilter(measurements);
console.log('Filtered states:', states);
```

### MCMC Sampling

```javascript
import { MetropolisHastings } from './src/index.js';

// Target: Standard normal distribution
const targetLogPDF = (x) => -0.5 * x[0] ** 2;

const mh = new MetropolisHastings(targetLogPDF, null, 1);
const { samples, acceptanceRate } = mh.sample(1000, [0], 500);

console.log('Generated', samples.length, 'samples');
console.log('Acceptance rate:', acceptanceRate);
```

## Examples

Comprehensive examples are provided in the `examples/` directory:

- **Bayesian Inference**: `examples/bayesian-inference/example.js`
- **Markov Chains**: `examples/markov-chains/example.js`
- **Hidden Markov Models**: `examples/hmm-applications/example.js`
- **Gaussian Processes & Kalman Filters**: `examples/gaussian-processes/example.js`

Run examples:
```bash
npm run example:bayesian
npm run example:markov
npm run example:hmm
npm run example:gp
```

## API Documentation

### Bayesian Models

#### NaiveBayes
- `fit(X, y)`: Train the classifier
- `predict(X)`: Predict classes
- `predictProba(X)`: Predict class probabilities
- `score(X, y)`: Calculate accuracy

#### BayesianNetwork
- `addNode(name, states)`: Add a node to the network
- `addEdge(parent, child)`: Add directed edge
- `setCPT(node, cpt)`: Set conditional probability table
- `inference(queryNode, evidence)`: Perform exact inference
- `sample(evidence, nSamples)`: Generate samples

### Markov Models

#### MarkovChain
- `generate(length, initialDist)`: Generate state sequence
- `sequenceProbability(sequence)`: Calculate sequence probability
- `stationaryDistribution()`: Compute stationary distribution
- `nStepTransition(n)`: Get n-step transition matrix
- `hittingTime(start, target)`: Estimate hitting time

#### HiddenMarkovModel
- `generate(length)`: Generate observation sequence
- `forward(observations)`: Forward algorithm
- `backward(observations)`: Backward algorithm
- `viterbi(observations)`: Find most likely state sequence
- `forwardBackward(observations)`: Compute state probabilities
- `baumWelch(observations, maxIter)`: Learn parameters

#### MCMC
- `MetropolisHastings`: Metropolis-Hastings sampler
- `GibbsSampler`: Gibbs sampling
- `HamiltonianMonteCarlo`: HMC sampler
- `effectiveSampleSize(samples)`: Compute ESS
- `gelmanRubin(chains)`: Convergence diagnostic

### Gaussian Models

#### GaussianProcess
- `fit(X, y)`: Train GP
- `predict(X_test, returnStd)`: Make predictions
- `sample(X_test, nSamples)`: Sample from posterior
- `optimizeHyperparameters(X, y)`: Optimize hyperparameters
- Available kernels: RBF, Matern32, Matern52, Linear, Polynomial, Periodic

#### KalmanFilter
- `predict()`: Prediction step
- `update(measurement)`: Update step
- `filter(measurement)`: Combined predict + update
- `batchFilter(measurements)`: Filter multiple measurements
- `smooth(measurements)`: RTS smoothing

#### ExtendedKalmanFilter
- Same API as KalmanFilter but for nonlinear systems
- Requires Jacobian functions

## Project Structure

```
Probabilistic-Models/
├── src/
│   ├── models/
│   │   ├── bayesian/         # Bayesian models
│   │   │   ├── NaiveBayes.js
│   │   │   └── BayesianNetwork.js
│   │   ├── markov/           # Markov models
│   │   │   ├── MarkovChain.js
│   │   │   ├── HiddenMarkovModel.js
│   │   │   └── MCMC.js
│   │   └── gaussian/         # Gaussian models
│   │       ├── GaussianProcess.js
│   │       └── KalmanFilter.js
│   ├── utils/                # Utility functions
│   │   ├── matrix.js
│   │   ├── statistics.js
│   │   └── validation.js
│   └── index.js              # Main exports
├── examples/                 # Example applications
│   ├── bayesian-inference/
│   ├── markov-chains/
│   ├── hmm-applications/
│   └── gaussian-processes/
├── tests/                    # Unit tests
│   ├── unit/
│   └── integration/
└── docs/                     # Documentation
```

## Testing

Run tests:
```bash
npm test
npm run test:coverage
npm run test:watch
```

## Use Cases

### Machine Learning
- Classification with Naive Bayes
- Non-parametric regression with Gaussian Processes
- Sequence labeling with HMMs

### Time Series Analysis
- State estimation with Kalman Filters
- Forecasting with Markov Chains
- Change point detection

### Natural Language Processing
- Part-of-speech tagging
- Named entity recognition
- Language modeling

### Computer Vision
- Object tracking with Kalman Filters
- Image segmentation
- Activity recognition

### Bioinformatics
- Gene finding with HMMs
- Protein structure prediction
- Sequence alignment

### Finance
- Portfolio optimization
- Risk modeling
- Time series forecasting

## Performance Considerations

- **Matrix operations** use the efficient `ml-matrix` library
- **MCMC samplers** support burn-in and thinning
- **Kalman filters** use numerically stable algorithms
- **Gaussian Processes** include hyperparameter optimization

For large datasets:
- Use thinning in MCMC sampling
- Consider sparse approximations for GPs
- Batch processing for Kalman filters

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Authors

- **SynthoraAI Team**

## Acknowledgments

- Built with modern JavaScript (ES6+)
- Uses `ml-matrix` for efficient matrix operations
- Implements algorithms from:
  - *Pattern Recognition and Machine Learning* by Christopher Bishop
  - *Probabilistic Graphical Models* by Daphne Koller and Nir Friedman
  - *Gaussian Processes for Machine Learning* by Rasmussen and Williams

## References

1. Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. Springer.
2. Koller, D., & Friedman, N. (2009). *Probabilistic Graphical Models*. MIT Press.
3. Rasmussen, C. E., & Williams, C. K. I. (2006). *Gaussian Processes for Machine Learning*. MIT Press.
4. Rabiner, L. R. (1989). A tutorial on hidden Markov models. *Proceedings of the IEEE*.
5. Kalman, R. E. (1960). A new approach to linear filtering and prediction problems. *Journal of Basic Engineering*.

## Version History

- **1.0.0** (2025): Initial release
  - Bayesian Networks and Naive Bayes
  - Markov Chains and Hidden Markov Models
  - MCMC sampling (Metropolis-Hastings, Gibbs, HMC)
  - Gaussian Processes with multiple kernels
  - Kalman Filters (standard and extended)
  - Comprehensive examples and documentation

## Support

For issues, questions, or contributions, please visit the GitHub repository.
