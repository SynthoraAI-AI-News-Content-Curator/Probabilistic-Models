/**
 * Validation utility module
 * Provides input validation functions for probabilistic models
 */

/**
 * Validate that a value is a number
 * @param {*} value - Value to validate
 * @param {string} name - Name of the parameter (for error messages)
 * @throws {TypeError} If value is not a number
 */
export function validateNumber(value, name = 'value') {
  if (typeof value !== 'number' || isNaN(value)) {
    throw new TypeError(`${name} must be a valid number, got ${typeof value}`);
  }
}

/**
 * Validate that a value is within a range
 * @param {number} value - Value to validate
 * @param {number} min - Minimum value (inclusive)
 * @param {number} max - Maximum value (inclusive)
 * @param {string} name - Name of the parameter
 * @throws {RangeError} If value is out of range
 */
export function validateRange(value, min, max, name = 'value') {
  validateNumber(value, name);
  if (value < min || value > max) {
    throw new RangeError(`${name} must be between ${min} and ${max}, got ${value}`);
  }
}

/**
 * Validate that a value is a probability (between 0 and 1)
 * @param {number} value - Value to validate
 * @param {string} name - Name of the parameter
 * @throws {RangeError} If value is not a valid probability
 */
export function validateProbability(value, name = 'probability') {
  validateRange(value, 0, 1, name);
}

/**
 * Validate that an array is not empty and contains only numbers
 * @param {Array} arr - Array to validate
 * @param {string} name - Name of the parameter
 * @throws {TypeError} If array is invalid
 */
export function validateNumberArray(arr, name = 'array') {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${name} must be an array, got ${typeof arr}`);
  }
  if (arr.length === 0) {
    throw new TypeError(`${name} must not be empty`);
  }
  arr.forEach((val, i) => {
    if (typeof val !== 'number' || isNaN(val)) {
      throw new TypeError(`${name}[${i}] must be a number, got ${typeof val}`);
    }
  });
}

/**
 * Validate that an array contains valid probabilities that sum to 1
 * @param {number[]} probabilities - Array of probabilities
 * @param {string} name - Name of the parameter
 * @param {number} tolerance - Tolerance for sum check
 * @throws {TypeError|RangeError} If probabilities are invalid
 */
export function validateProbabilityDistribution(probabilities, name = 'probabilities', tolerance = 1e-6) {
  validateNumberArray(probabilities, name);

  probabilities.forEach((p, i) => {
    if (p < 0 || p > 1) {
      throw new RangeError(`${name}[${i}] must be between 0 and 1, got ${p}`);
    }
  });

  const sum = probabilities.reduce((acc, p) => acc + p, 0);
  if (Math.abs(sum - 1) > tolerance) {
    throw new RangeError(`${name} must sum to 1, got ${sum}`);
  }
}

/**
 * Validate that a matrix is valid (2D array of numbers)
 * @param {number[][]} matrix - Matrix to validate
 * @param {string} name - Name of the parameter
 * @throws {TypeError} If matrix is invalid
 */
export function validateMatrix(matrix, name = 'matrix') {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    throw new TypeError(`${name} must be a non-empty array`);
  }

  const cols = matrix[0].length;
  if (cols === 0) {
    throw new TypeError(`${name} rows must not be empty`);
  }

  matrix.forEach((row, i) => {
    if (!Array.isArray(row)) {
      throw new TypeError(`${name}[${i}] must be an array`);
    }
    if (row.length !== cols) {
      throw new TypeError(`${name} rows must have equal length`);
    }
    row.forEach((val, j) => {
      if (typeof val !== 'number' || isNaN(val)) {
        throw new TypeError(`${name}[${i}][${j}] must be a number, got ${typeof val}`);
      }
    });
  });
}

/**
 * Validate that a matrix is square
 * @param {number[][]} matrix - Matrix to validate
 * @param {string} name - Name of the parameter
 * @throws {TypeError} If matrix is not square
 */
export function validateSquareMatrix(matrix, name = 'matrix') {
  validateMatrix(matrix, name);
  if (matrix.length !== matrix[0].length) {
    throw new TypeError(`${name} must be square (${matrix.length}x${matrix[0].length})`);
  }
}

/**
 * Validate that a matrix is a stochastic matrix (rows sum to 1)
 * @param {number[][]} matrix - Matrix to validate
 * @param {string} name - Name of the parameter
 * @param {number} tolerance - Tolerance for sum check
 * @throws {TypeError|RangeError} If matrix is invalid
 */
export function validateStochasticMatrix(matrix, name = 'matrix', tolerance = 1e-6) {
  validateMatrix(matrix, name);

  matrix.forEach((row, i) => {
    row.forEach((val, j) => {
      if (val < 0 || val > 1) {
        throw new RangeError(`${name}[${i}][${j}] must be between 0 and 1, got ${val}`);
      }
    });

    const sum = row.reduce((acc, val) => acc + val, 0);
    if (Math.abs(sum - 1) > tolerance) {
      throw new RangeError(`${name} row ${i} must sum to 1, got ${sum}`);
    }
  });
}

/**
 * Validate that dimensions match
 * @param {number} actual - Actual dimension
 * @param {number} expected - Expected dimension
 * @param {string} name - Name of the parameter
 * @throws {TypeError} If dimensions don't match
 */
export function validateDimension(actual, expected, name = 'dimension') {
  if (actual !== expected) {
    throw new TypeError(`${name} mismatch: expected ${expected}, got ${actual}`);
  }
}

/**
 * Validate that arrays have the same length
 * @param {Array} arr1 - First array
 * @param {Array} arr2 - Second array
 * @param {string} name1 - Name of first array
 * @param {string} name2 - Name of second array
 * @throws {TypeError} If lengths don't match
 */
export function validateSameLength(arr1, arr2, name1 = 'array1', name2 = 'array2') {
  if (arr1.length !== arr2.length) {
    throw new TypeError(`${name1} and ${name2} must have same length (${arr1.length} vs ${arr2.length})`);
  }
}

/**
 * Validate that a matrix is positive definite
 * @param {number[][]} matrix - Matrix to validate
 * @param {string} name - Name of the parameter
 * @throws {TypeError} If matrix is not positive definite
 */
export function validatePositiveDefinite(matrix, name = 'matrix') {
  validateSquareMatrix(matrix, name);

  // Check if all leading principal minors are positive
  for (let k = 1; k <= matrix.length; k++) {
    const minor = matrix.slice(0, k).map(row => row.slice(0, k));
    const det = calculateDeterminant(minor);
    if (det <= 0) {
      throw new TypeError(`${name} must be positive definite (leading principal minor ${k} has determinant ${det})`);
    }
  }
}

/**
 * Validate that a value is an integer
 * @param {*} value - Value to validate
 * @param {string} name - Name of the parameter
 * @throws {TypeError} If value is not an integer
 */
export function validateInteger(value, name = 'value') {
  validateNumber(value, name);
  if (!Number.isInteger(value)) {
    throw new TypeError(`${name} must be an integer, got ${value}`);
  }
}

/**
 * Validate that a value is a positive integer
 * @param {*} value - Value to validate
 * @param {string} name - Name of the parameter
 * @throws {TypeError|RangeError} If value is not a positive integer
 */
export function validatePositiveInteger(value, name = 'value') {
  validateInteger(value, name);
  if (value <= 0) {
    throw new RangeError(`${name} must be positive, got ${value}`);
  }
}

// Helper function for determinant calculation
function calculateDeterminant(matrix) {
  const n = matrix.length;
  if (n === 1) return matrix[0][0];
  if (n === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];

  let det = 0;
  for (let j = 0; j < n; j++) {
    const minor = matrix
      .slice(1)
      .map(row => row.filter((_, i) => i !== j));
    det += Math.pow(-1, j) * matrix[0][j] * calculateDeterminant(minor);
  }
  return det;
}

export default {
  validateNumber,
  validateRange,
  validateProbability,
  validateNumberArray,
  validateProbabilityDistribution,
  validateMatrix,
  validateSquareMatrix,
  validateStochasticMatrix,
  validateDimension,
  validateSameLength,
  validatePositiveDefinite,
  validateInteger,
  validatePositiveInteger
};
