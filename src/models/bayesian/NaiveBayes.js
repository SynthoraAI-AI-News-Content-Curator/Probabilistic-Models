/**
 * Naive Bayes Classifier
 * Implements Gaussian Naive Bayes for classification tasks
 */

import { mean, variance, normalPDF } from '../../utils/statistics.js';
import { validateNumberArray, validateInteger } from '../../utils/validation.js';

export class NaiveBayes {
  constructor() {
    this.classes = [];
    this.classPriors = new Map();
    this.featureStats = new Map(); // { class: { feature: { mean, variance } } }
    this.trained = false;
  }

  /**
   * Train the Naive Bayes classifier
   * @param {number[][]} X - Training features (n_samples x n_features)
   * @param {number[]} y - Training labels
   */
  fit(X, y) {
    if (X.length !== y.length) {
      throw new Error('X and y must have same number of samples');
    }

    // Get unique classes
    this.classes = [...new Set(y)].sort();
    const n_samples = y.length;
    const n_features = X[0].length;

    // Calculate class priors
    for (const cls of this.classes) {
      const count = y.filter(label => label === cls).length;
      this.classPriors.set(cls, count / n_samples);
    }

    // Calculate feature statistics for each class
    for (const cls of this.classes) {
      const classFeatures = new Map();

      // Get samples for this class
      const classSamples = X.filter((_, i) => y[i] === cls);

      // Calculate mean and variance for each feature
      for (let f = 0; f < n_features; f++) {
        const featureValues = classSamples.map(sample => sample[f]);
        const featureMean = mean(featureValues);
        const featureVar = variance(featureValues);

        classFeatures.set(f, {
          mean: featureMean,
          variance: featureVar + 1e-9 // Add small epsilon to avoid division by zero
        });
      }

      this.featureStats.set(cls, classFeatures);
    }

    this.trained = true;
  }

  /**
   * Predict class for new samples
   * @param {number[][]} X - Test features
   * @returns {number[]} Predicted labels
   */
  predict(X) {
    if (!this.trained) {
      throw new Error('Model must be trained before prediction');
    }

    return X.map(sample => this.predictSingle(sample));
  }

  /**
   * Predict class for a single sample
   * @param {number[]} x - Single feature vector
   * @returns {number} Predicted class
   */
  predictSingle(x) {
    let maxProb = -Infinity;
    let predictedClass = null;

    for (const cls of this.classes) {
      const prob = this.calculatePosterior(x, cls);

      if (prob > maxProb) {
        maxProb = prob;
        predictedClass = cls;
      }
    }

    return predictedClass;
  }

  /**
   * Predict class probabilities for new samples
   * @param {number[][]} X - Test features
   * @returns {Object[]} Array of probability distributions
   */
  predictProba(X) {
    if (!this.trained) {
      throw new Error('Model must be trained before prediction');
    }

    return X.map(sample => this.predictProbaSingle(sample));
  }

  /**
   * Predict class probabilities for a single sample
   * @param {number[]} x - Single feature vector
   * @returns {Object} Probability distribution over classes
   */
  predictProbaSingle(x) {
    const logProbs = {};
    let maxLogProb = -Infinity;

    // Calculate log probabilities for numerical stability
    for (const cls of this.classes) {
      const logProb = this.calculateLogPosterior(x, cls);
      logProbs[cls] = logProb;
      maxLogProb = Math.max(maxLogProb, logProb);
    }

    // Convert to probabilities using log-sum-exp trick
    const probs = {};
    let sumExp = 0;

    for (const cls of this.classes) {
      const expVal = Math.exp(logProbs[cls] - maxLogProb);
      probs[cls] = expVal;
      sumExp += expVal;
    }

    // Normalize
    for (const cls of this.classes) {
      probs[cls] /= sumExp;
    }

    return probs;
  }

  /**
   * Calculate posterior probability for a class (log space)
   * @param {number[]} x - Feature vector
   * @param {number} cls - Class label
   * @returns {number} Log posterior probability
   */
  calculateLogPosterior(x, cls) {
    // Start with log prior
    let logProb = Math.log(this.classPriors.get(cls));

    // Add log likelihoods for each feature
    const featureStats = this.featureStats.get(cls);

    for (let f = 0; f < x.length; f++) {
      const stats = featureStats.get(f);
      const pdf = normalPDF(x[f], stats.mean, Math.sqrt(stats.variance));
      logProb += Math.log(pdf + 1e-10); // Add epsilon to avoid log(0)
    }

    return logProb;
  }

  /**
   * Calculate posterior probability for a class
   * @param {number[]} x - Feature vector
   * @param {number} cls - Class label
   * @returns {number} Posterior probability (unnormalized)
   */
  calculatePosterior(x, cls) {
    return Math.exp(this.calculateLogPosterior(x, cls));
  }

  /**
   * Calculate accuracy on test data
   * @param {number[][]} X - Test features
   * @param {number[]} y - True labels
   * @returns {number} Accuracy score
   */
  score(X, y) {
    const predictions = this.predict(X);
    const correct = predictions.filter((pred, i) => pred === y[i]).length;
    return correct / y.length;
  }

  /**
   * Get model parameters
   * @returns {Object} Model parameters
   */
  getParams() {
    return {
      classes: this.classes,
      classPriors: Object.fromEntries(this.classPriors),
      featureStats: Object.fromEntries(
        Array.from(this.featureStats.entries()).map(([cls, stats]) => [
          cls,
          Object.fromEntries(stats)
        ])
      )
    };
  }
}

export default NaiveBayes;
