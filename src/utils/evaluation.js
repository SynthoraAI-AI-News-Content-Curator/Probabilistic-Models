/**
 * Model Evaluation Utilities
 * Provides metrics and tools for evaluating probabilistic models
 */

import { validateNumberArray, validateSameLength } from './validation.js';

/**
 * Calculate classification accuracy
 * @param {Array} yTrue - True labels
 * @param {Array} yPred - Predicted labels
 * @returns {number} Accuracy score
 */
export function accuracy(yTrue, yPred) {
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const correct = yTrue.filter((val, i) => val === yPred[i]).length;
  return correct / yTrue.length;
}

/**
 * Calculate precision score
 * @param {Array} yTrue - True labels
 * @param {Array} yPred - Predicted labels
 * @param {*} positiveClass - Positive class label
 * @returns {number} Precision score
 */
export function precision(yTrue, yPred, positiveClass = 1) {
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const truePositives = yTrue.filter((val, i) => val === positiveClass && yPred[i] === positiveClass).length;
  const predictedPositives = yPred.filter(val => val === positiveClass).length;

  return predictedPositives === 0 ? 0 : truePositives / predictedPositives;
}

/**
 * Calculate recall score
 * @param {Array} yTrue - True labels
 * @param {Array} yPred - Predicted labels
 * @param {*} positiveClass - Positive class label
 * @returns {number} Recall score
 */
export function recall(yTrue, yPred, positiveClass = 1) {
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const truePositives = yTrue.filter((val, i) => val === positiveClass && yPred[i] === positiveClass).length;
  const actualPositives = yTrue.filter(val => val === positiveClass).length;

  return actualPositives === 0 ? 0 : truePositives / actualPositives;
}

/**
 * Calculate F1 score
 * @param {Array} yTrue - True labels
 * @param {Array} yPred - Predicted labels
 * @param {*} positiveClass - Positive class label
 * @returns {number} F1 score
 */
export function f1Score(yTrue, yPred, positiveClass = 1) {
  const p = precision(yTrue, yPred, positiveClass);
  const r = recall(yTrue, yPred, positiveClass);

  return (p + r) === 0 ? 0 : 2 * (p * r) / (p + r);
}

/**
 * Calculate confusion matrix
 * @param {Array} yTrue - True labels
 * @param {Array} yPred - Predicted labels
 * @returns {Object} Confusion matrix
 */
export function confusionMatrix(yTrue, yPred) {
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const classes = [...new Set([...yTrue, ...yPred])].sort();
  const n = classes.length;
  const matrix = Array(n).fill(0).map(() => Array(n).fill(0));

  for (let i = 0; i < yTrue.length; i++) {
    const trueIdx = classes.indexOf(yTrue[i]);
    const predIdx = classes.indexOf(yPred[i]);
    matrix[trueIdx][predIdx]++;
  }

  return { matrix, classes };
}

/**
 * Calculate mean squared error
 * @param {number[]} yTrue - True values
 * @param {number[]} yPred - Predicted values
 * @returns {number} MSE
 */
export function meanSquaredError(yTrue, yPred) {
  validateNumberArray(yTrue, 'yTrue');
  validateNumberArray(yPred, 'yPred');
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const mse = yTrue.reduce((sum, val, i) => sum + (val - yPred[i]) ** 2, 0) / yTrue.length;
  return mse;
}

/**
 * Calculate root mean squared error
 * @param {number[]} yTrue - True values
 * @param {number[]} yPred - Predicted values
 * @returns {number} RMSE
 */
export function rootMeanSquaredError(yTrue, yPred) {
  return Math.sqrt(meanSquaredError(yTrue, yPred));
}

/**
 * Calculate mean absolute error
 * @param {number[]} yTrue - True values
 * @param {number[]} yPred - Predicted values
 * @returns {number} MAE
 */
export function meanAbsoluteError(yTrue, yPred) {
  validateNumberArray(yTrue, 'yTrue');
  validateNumberArray(yPred, 'yPred');
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const mae = yTrue.reduce((sum, val, i) => sum + Math.abs(val - yPred[i]), 0) / yTrue.length;
  return mae;
}

/**
 * Calculate R-squared (coefficient of determination)
 * @param {number[]} yTrue - True values
 * @param {number[]} yPred - Predicted values
 * @returns {number} R² score
 */
export function r2Score(yTrue, yPred) {
  validateNumberArray(yTrue, 'yTrue');
  validateNumberArray(yPred, 'yPred');
  validateSameLength(yTrue, yPred, 'yTrue', 'yPred');

  const yMean = yTrue.reduce((sum, val) => sum + val, 0) / yTrue.length;
  const ssTot = yTrue.reduce((sum, val) => sum + (val - yMean) ** 2, 0);
  const ssRes = yTrue.reduce((sum, val, i) => sum + (val - yPred[i]) ** 2, 0);

  return 1 - (ssRes / ssTot);
}

/**
 * Calculate log loss (cross-entropy)
 * @param {Array} yTrue - True labels
 * @param {Array} yPredProba - Predicted probabilities
 * @returns {number} Log loss
 */
export function logLoss(yTrue, yPredProba) {
  validateSameLength(yTrue, yPredProba, 'yTrue', 'yPredProba');

  let loss = 0;
  const eps = 1e-15;

  for (let i = 0; i < yTrue.length; i++) {
    const p = Math.max(eps, Math.min(1 - eps, yPredProba[i]));
    loss += yTrue[i] * Math.log(p) + (1 - yTrue[i]) * Math.log(1 - p);
  }

  return -loss / yTrue.length;
}

/**
 * K-fold cross-validation
 * @param {Function} model - Model class (must have fit and predict methods)
 * @param {Array} X - Feature matrix
 * @param {Array} y - Target vector
 * @param {number} k - Number of folds
 * @param {Function} scoreFn - Scoring function
 * @returns {Object} Cross-validation results
 */
export function crossValidate(model, X, y, k = 5, scoreFn = accuracy) {
  const n = X.length;
  const foldSize = Math.floor(n / k);
  const scores = [];

  // Shuffle indices
  const indices = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  for (let fold = 0; fold < k; fold++) {
    const testStart = fold * foldSize;
    const testEnd = fold === k - 1 ? n : (fold + 1) * foldSize;

    // Split data
    const trainIndices = [...indices.slice(0, testStart), ...indices.slice(testEnd)];
    const testIndices = indices.slice(testStart, testEnd);

    const X_train = trainIndices.map(i => X[i]);
    const y_train = trainIndices.map(i => y[i]);
    const X_test = testIndices.map(i => X[i]);
    const y_test = testIndices.map(i => y[i]);

    // Train and evaluate
    const foldModel = new model.constructor();
    if (model.fit) {
      foldModel.fit(X_train, y_train);
    }

    const y_pred = foldModel.predict(X_test);
    const score = scoreFn(y_test, y_pred);
    scores.push(score);
  }

  const meanScore = scores.reduce((sum, s) => sum + s, 0) / k;
  const stdScore = Math.sqrt(
    scores.reduce((sum, s) => sum + (s - meanScore) ** 2, 0) / k
  );

  return {
    scores,
    meanScore,
    stdScore
  };
}

/**
 * Train-test split
 * @param {Array} X - Feature matrix
 * @param {Array} y - Target vector
 * @param {number} testSize - Proportion of test set (0-1)
 * @param {boolean} shuffle - Whether to shuffle data
 * @returns {Object} Split data
 */
export function trainTestSplit(X, y, testSize = 0.2, shuffle = true) {
  validateSameLength(X, y, 'X', 'y');

  const n = X.length;
  const testN = Math.floor(n * testSize);
  const trainN = n - testN;

  let indices = Array.from({ length: n }, (_, i) => i);

  if (shuffle) {
    // Fisher-Yates shuffle
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
  }

  const trainIndices = indices.slice(0, trainN);
  const testIndices = indices.slice(trainN);

  return {
    X_train: trainIndices.map(i => X[i]),
    X_test: testIndices.map(i => X[i]),
    y_train: trainIndices.map(i => y[i]),
    y_test: testIndices.map(i => y[i])
  };
}

/**
 * Calculate Area Under ROC Curve (AUC-ROC)
 * @param {Array} yTrue - True binary labels
 * @param {Array} yScore - Predicted scores
 * @returns {number} AUC score
 */
export function aucRoc(yTrue, yScore) {
  validateSameLength(yTrue, yScore, 'yTrue', 'yScore');

  // Create pairs and sort by score
  const pairs = yTrue.map((label, i) => ({ label, score: yScore[i] }));
  pairs.sort((a, b) => b.score - a.score);

  let auc = 0;
  let tpCount = 0;
  let fpCount = 0;
  const totalPositives = yTrue.filter(y => y === 1).length;
  const totalNegatives = yTrue.length - totalPositives;

  for (const pair of pairs) {
    if (pair.label === 1) {
      tpCount++;
    } else {
      auc += tpCount;
      fpCount++;
    }
  }

  return totalPositives === 0 || totalNegatives === 0 ? 0 : auc / (totalPositives * totalNegatives);
}

/**
 * Bootstrap confidence interval
 * @param {Array} data - Sample data
 * @param {Function} statistic - Function to calculate statistic
 * @param {number} nBootstrap - Number of bootstrap samples
 * @param {number} alpha - Significance level
 * @returns {Object} Confidence interval
 */
export function bootstrapCI(data, statistic = mean => mean, nBootstrap = 1000, alpha = 0.05) {
  const bootstrapStats = [];

  for (let b = 0; b < nBootstrap; b++) {
    // Resample with replacement
    const resample = [];
    for (let i = 0; i < data.length; i++) {
      resample.push(data[Math.floor(Math.random() * data.length)]);
    }

    bootstrapStats.push(statistic(resample));
  }

  // Sort bootstrap statistics
  bootstrapStats.sort((a, b) => a - b);

  // Calculate percentiles
  const lowerIdx = Math.floor((alpha / 2) * nBootstrap);
  const upperIdx = Math.floor((1 - alpha / 2) * nBootstrap);

  return {
    lower: bootstrapStats[lowerIdx],
    upper: bootstrapStats[upperIdx],
    mean: bootstrapStats.reduce((sum, s) => sum + s, 0) / nBootstrap
  };
}

export default {
  accuracy,
  precision,
  recall,
  f1Score,
  confusionMatrix,
  meanSquaredError,
  rootMeanSquaredError,
  meanAbsoluteError,
  r2Score,
  logLoss,
  crossValidate,
  trainTestSplit,
  aucRoc,
  bootstrapCI
};
