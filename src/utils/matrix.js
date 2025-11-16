/**
 * Matrix operations utility module
 * Provides essential matrix operations for probabilistic models
 */

import { Matrix } from 'ml-matrix';
import * as math from 'mathjs';

/**
 * Create a matrix from a 2D array
 * @param {number[][]} data - 2D array of numbers
 * @returns {Matrix} Matrix object
 */
export function createMatrix(data) {
  return new Matrix(data);
}

/**
 * Matrix multiplication
 * @param {Matrix|number[][]} a - First matrix
 * @param {Matrix|number[][]} b - Second matrix
 * @returns {Matrix} Result of multiplication
 */
export function multiply(a, b) {
  const matA = a instanceof Matrix ? a : new Matrix(a);
  const matB = b instanceof Matrix ? b : new Matrix(b);
  return matA.mmul(matB);
}

/**
 * Matrix addition
 * @param {Matrix|number[][]} a - First matrix
 * @param {Matrix|number[][]} b - Second matrix
 * @returns {Matrix} Result of addition
 */
export function add(a, b) {
  const matA = a instanceof Matrix ? a : new Matrix(a);
  const matB = b instanceof Matrix ? b : new Matrix(b);
  return matA.add(matB);
}

/**
 * Matrix transpose
 * @param {Matrix|number[][]} matrix - Matrix to transpose
 * @returns {Matrix} Transposed matrix
 */
export function transpose(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  return mat.transpose();
}

/**
 * Matrix inverse
 * @param {Matrix|number[][]} matrix - Matrix to invert
 * @returns {Matrix} Inverted matrix
 */
export function inverse(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  return mat.inverse();
}

/**
 * Calculate determinant of a matrix
 * @param {Matrix|number[][]} matrix - Input matrix
 * @returns {number} Determinant value
 */
export function determinant(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  return math.det(mat.to2DArray());
}

/**
 * Create an identity matrix
 * @param {number} size - Size of the identity matrix
 * @returns {Matrix} Identity matrix
 */
export function identity(size) {
  return Matrix.eye(size);
}

/**
 * Create a matrix filled with zeros
 * @param {number} rows - Number of rows
 * @param {number} cols - Number of columns
 * @returns {Matrix} Zero matrix
 */
export function zeros(rows, cols) {
  return Matrix.zeros(rows, cols);
}

/**
 * Create a matrix filled with ones
 * @param {number} rows - Number of rows
 * @param {number} cols - Number of columns
 * @returns {Matrix} Ones matrix
 */
export function ones(rows, cols) {
  return Matrix.ones(rows, cols);
}

/**
 * Calculate eigenvalues and eigenvectors
 * @param {Matrix|number[][]} matrix - Input matrix
 * @returns {Object} Object containing eigenvalues and eigenvectors
 */
export function eigen(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  const eig = math.eigs(mat.to2DArray());
  return {
    values: eig.values,
    vectors: eig.vectors
  };
}

/**
 * Cholesky decomposition
 * @param {Matrix|number[][]} matrix - Positive definite matrix
 * @returns {Matrix} Lower triangular matrix L such that A = L * L^T
 */
export function cholesky(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  const L = math.lup(mat.to2DArray());
  return new Matrix(L);
}

/**
 * Normalize matrix rows to sum to 1 (useful for probability matrices)
 * @param {Matrix|number[][]} matrix - Input matrix
 * @returns {Matrix} Normalized matrix
 */
export function normalizeRows(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  const result = mat.clone();

  for (let i = 0; i < result.rows; i++) {
    const rowSum = result.getRow(i).reduce((sum, val) => sum + val, 0);
    if (rowSum > 0) {
      for (let j = 0; j < result.columns; j++) {
        result.set(i, j, result.get(i, j) / rowSum);
      }
    }
  }

  return result;
}

/**
 * Check if matrix is positive definite
 * @param {Matrix|number[][]} matrix - Input matrix
 * @returns {boolean} True if positive definite
 */
export function isPositiveDefinite(matrix) {
  const mat = matrix instanceof Matrix ? matrix : new Matrix(matrix);
  try {
    const eig = math.eigs(mat.to2DArray());
    return eig.values.every(val => val > 0);
  } catch {
    return false;
  }
}

export default {
  createMatrix,
  multiply,
  add,
  transpose,
  inverse,
  determinant,
  identity,
  zeros,
  ones,
  eigen,
  cholesky,
  normalizeRows,
  isPositiveDefinite
};
