/**
 * Probabilistic Models Library
 * A comprehensive collection of probabilistic models and statistical tools
 */

// Bayesian Models
export { NaiveBayes } from './models/bayesian/NaiveBayes.js';
export { BayesianNetwork } from './models/bayesian/BayesianNetwork.js';

// Markov Models
export { MarkovChain } from './models/markov/MarkovChain.js';
export { HiddenMarkovModel } from './models/markov/HiddenMarkovModel.js';
export {
  MetropolisHastings,
  GibbsSampler,
  HamiltonianMonteCarlo,
  effectiveSampleSize,
  gelmanRubin
} from './models/markov/MCMC.js';

// Gaussian Models
export { GaussianProcess, Kernels } from './models/gaussian/GaussianProcess.js';
export { KalmanFilter, ExtendedKalmanFilter } from './models/gaussian/KalmanFilter.js';
export {
  ParticleFilter,
  AuxiliaryParticleFilter,
  RegularizedParticleFilter
} from './models/gaussian/ParticleFilter.js';

// Probability Distributions
export { Normal, MultivariateNormal } from './models/distributions/Normal.js';
export { Bernoulli, Binomial, Multinomial, Poisson } from './models/distributions/Discrete.js';

// Utilities
export * as MatrixUtils from './utils/matrix.js';
export * as StatsUtils from './utils/statistics.js';
export * as ValidationUtils from './utils/validation.js';
export * as EvaluationUtils from './utils/evaluation.js';

// Version
export const version = '1.0.0';

// Default export
export default {
  // Bayesian
  NaiveBayes,
  BayesianNetwork,

  // Markov
  MarkovChain,
  HiddenMarkovModel,
  MetropolisHastings,
  GibbsSampler,
  HamiltonianMonteCarlo,

  // Gaussian
  GaussianProcess,
  Kernels,
  KalmanFilter,
  ExtendedKalmanFilter,
  ParticleFilter,
  AuxiliaryParticleFilter,
  RegularizedParticleFilter,

  // Distributions
  Normal,
  MultivariateNormal,
  Bernoulli,
  Binomial,
  Multinomial,
  Poisson,

  // Utils
  MatrixUtils,
  StatsUtils,
  ValidationUtils,
  EvaluationUtils,

  version
};
