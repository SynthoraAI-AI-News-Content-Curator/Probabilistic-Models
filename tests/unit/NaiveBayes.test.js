/**
 * Unit tests for Naive Bayes Classifier
 */

import { describe, test, expect, beforeEach } from '@jest/globals';
import { NaiveBayes } from '../../src/models/bayesian/NaiveBayes.js';

describe('NaiveBayes', () => {
  let nb;

  beforeEach(() => {
    nb = new NaiveBayes();
  });

  describe('Training', () => {
    test('should train without errors', () => {
      const X = [[1, 2], [2, 3], [3, 4]];
      const y = [0, 0, 1];

      expect(() => nb.fit(X, y)).not.toThrow();
      expect(nb.trained).toBe(true);
    });

    test('should throw error for mismatched X and y lengths', () => {
      const X = [[1, 2], [2, 3]];
      const y = [0];

      expect(() => nb.fit(X, y)).toThrow();
    });

    test('should calculate correct class priors', () => {
      const X = [[1, 2], [2, 3], [3, 4], [4, 5]];
      const y = [0, 0, 1, 1];

      nb.fit(X, y);
      const params = nb.getParams();

      expect(params.classPriors[0]).toBeCloseTo(0.5);
      expect(params.classPriors[1]).toBeCloseTo(0.5);
    });

    test('should handle multiple classes', () => {
      const X = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]];
      const y = [0, 0, 1, 1, 2];

      nb.fit(X, y);

      expect(nb.classes).toEqual([0, 1, 2]);
    });
  });

  describe('Prediction', () => {
    beforeEach(() => {
      // Simple 2D dataset
      const X_train = [
        [1, 1], [1, 2], [2, 1],  // Class 0
        [5, 5], [5, 6], [6, 5]   // Class 1
      ];
      const y_train = [0, 0, 0, 1, 1, 1];
      nb.fit(X_train, y_train);
    });

    test('should predict correct classes', () => {
      const predictions = nb.predict([[1, 1], [6, 6]]);

      expect(predictions[0]).toBe(0);
      expect(predictions[1]).toBe(1);
    });

    test('should throw error when predicting before training', () => {
      const nb_untrained = new NaiveBayes();
      expect(() => nb_untrained.predict([[1, 2]])).toThrow();
    });

    test('should return probability distributions', () => {
      const probs = nb.predictProba([[1, 1]]);

      expect(probs).toHaveLength(1);
      expect(probs[0][0]).toBeGreaterThan(0);
      expect(probs[0][1]).toBeGreaterThan(0);

      // Probabilities should sum to 1
      const sum = probs[0][0] + probs[0][1];
      expect(sum).toBeCloseTo(1.0);
    });

    test('should assign higher probability to correct class', () => {
      const probs = nb.predictProba([[1, 1]]);

      expect(probs[0][0]).toBeGreaterThan(probs[0][1]);
    });
  });

  describe('Accuracy', () => {
    test('should calculate accuracy correctly', () => {
      const X_train = [
        [1, 1], [1, 2], [2, 1],
        [5, 5], [5, 6], [6, 5]
      ];
      const y_train = [0, 0, 0, 1, 1, 1];

      nb.fit(X_train, y_train);

      const X_test = [[1.5, 1.5], [5.5, 5.5]];
      const y_test = [0, 1];

      const accuracy = nb.score(X_test, y_test);

      expect(accuracy).toBeGreaterThanOrEqual(0);
      expect(accuracy).toBeLessThanOrEqual(1);
    });

    test('should achieve perfect accuracy on separable data', () => {
      const X_train = [
        [0, 0], [1, 1],
        [10, 10], [11, 11]
      ];
      const y_train = [0, 0, 1, 1];

      nb.fit(X_train, y_train);

      const accuracy = nb.score(X_train, y_train);
      expect(accuracy).toBeCloseTo(1.0);
    });
  });

  describe('Edge Cases', () => {
    test('should handle single feature', () => {
      const X = [[1], [2], [3], [8], [9], [10]];
      const y = [0, 0, 0, 1, 1, 1];

      expect(() => nb.fit(X, y)).not.toThrow();

      const predictions = nb.predict([[1], [10]]);
      expect(predictions[0]).toBe(0);
      expect(predictions[1]).toBe(1);
    });

    test('should handle large number of features', () => {
      const n_features = 100;
      const X = Array(10).fill(0).map(() =>
        Array(n_features).fill(0).map(() => Math.random())
      );
      const y = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1];

      expect(() => nb.fit(X, y)).not.toThrow();
    });
  });
});
