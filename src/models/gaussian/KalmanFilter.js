/**
 * Kalman Filter
 * Implements standard Kalman Filter and Extended Kalman Filter for state estimation
 */

import { Matrix } from 'ml-matrix';
import { multiply, add, transpose, inverse, identity } from '../../utils/matrix.js';
import { validateMatrix, validateNumberArray } from '../../utils/validation.js';

export class KalmanFilter {
  /**
   * Create a Kalman Filter
   * @param {number} stateDim - Dimension of state vector
   * @param {number} measurementDim - Dimension of measurement vector
   * @param {number[][]} F - State transition matrix
   * @param {number[][]} H - Measurement matrix
   * @param {number[][]} Q - Process noise covariance
   * @param {number[][]} R - Measurement noise covariance
   * @param {number[]} x0 - Initial state estimate
   * @param {number[][]} P0 - Initial state covariance
   */
  constructor(stateDim, measurementDim, F, H, Q, R, x0 = null, P0 = null) {
    this.stateDim = stateDim;
    this.measurementDim = measurementDim;

    // State transition matrix
    this.F = new Matrix(F);

    // Measurement matrix
    this.H = new Matrix(H);

    // Process noise covariance
    this.Q = new Matrix(Q);

    // Measurement noise covariance
    this.R = new Matrix(R);

    // Initial state estimate
    this.x = x0 ? Matrix.columnVector(x0) : Matrix.zeros(stateDim, 1);

    // Initial state covariance
    this.P = P0 ? new Matrix(P0) : Matrix.eye(stateDim);

    // History
    this.stateHistory = [];
    this.covarianceHistory = [];
  }

  /**
   * Predict step (time update)
   * @param {number[][]} F - State transition matrix (optional, uses default if not provided)
   * @param {number[][]} Q - Process noise covariance (optional)
   */
  predict(F = null, Q = null) {
    const F_matrix = F ? new Matrix(F) : this.F;
    const Q_matrix = Q ? new Matrix(Q) : this.Q;

    // Predict state: x = F * x
    this.x = F_matrix.mmul(this.x);

    // Predict covariance: P = F * P * F^T + Q
    this.P = F_matrix.mmul(this.P).mmul(F_matrix.transpose()).add(Q_matrix);

    return {
      state: this.x.to1DArray(),
      covariance: this.P.to2DArray()
    };
  }

  /**
   * Update step (measurement update)
   * @param {number[]} z - Measurement vector
   * @param {number[][]} H - Measurement matrix (optional)
   * @param {number[][]} R - Measurement noise covariance (optional)
   */
  update(z, H = null, R = null) {
    const H_matrix = H ? new Matrix(H) : this.H;
    const R_matrix = R ? new Matrix(R) : this.R;
    const z_vector = Matrix.columnVector(z);

    // Innovation (measurement residual): y = z - H * x
    const y = z_vector.sub(H_matrix.mmul(this.x));

    // Innovation covariance: S = H * P * H^T + R
    const S = H_matrix.mmul(this.P).mmul(H_matrix.transpose()).add(R_matrix);

    // Kalman gain: K = P * H^T * S^(-1)
    const K = this.P.mmul(H_matrix.transpose()).mmul(S.inverse());

    // Update state estimate: x = x + K * y
    this.x = this.x.add(K.mmul(y));

    // Update covariance estimate: P = (I - K * H) * P
    const I = Matrix.eye(this.stateDim);
    this.P = I.sub(K.mmul(H_matrix)).mmul(this.P);

    // Store history
    this.stateHistory.push(this.x.to1DArray());
    this.covarianceHistory.push(this.P.to2DArray());

    return {
      state: this.x.to1DArray(),
      covariance: this.P.to2DArray(),
      innovation: y.to1DArray(),
      kalmanGain: K.to2DArray()
    };
  }

  /**
   * Run one complete filter cycle (predict + update)
   * @param {number[]} measurement - Measurement vector
   * @returns {Object} Filtered state and covariance
   */
  filter(measurement) {
    this.predict();
    return this.update(measurement);
  }

  /**
   * Batch filter multiple measurements
   * @param {number[][]} measurements - Array of measurement vectors
   * @returns {Object} Arrays of states and covariances
   */
  batchFilter(measurements) {
    const states = [];
    const covariances = [];

    for (const z of measurements) {
      const result = this.filter(z);
      states.push(result.state);
      covariances.push(result.covariance);
    }

    return { states, covariances };
  }

  /**
   * Rauch-Tung-Striebel (RTS) smoother
   * @param {number[][]} measurements - Array of measurements
   * @returns {Object} Smoothed states and covariances
   */
  smooth(measurements) {
    // Forward pass (filter)
    const { states, covariances } = this.batchFilter(measurements);
    const n = states.length;

    // Initialize smoothed estimates
    const smoothedStates = [...states];
    const smoothedCovariances = [...covariances];

    // Backward pass
    for (let k = n - 2; k >= 0; k--) {
      const x_filtered = Matrix.columnVector(states[k]);
      const P_filtered = new Matrix(covariances[k]);

      const x_predicted = this.F.mmul(x_filtered);
      const P_predicted = this.F.mmul(P_filtered).mmul(this.F.transpose()).add(this.Q);

      // Smoother gain: C = P_filtered * F^T * P_predicted^(-1)
      const C = P_filtered.mmul(this.F.transpose()).mmul(P_predicted.inverse());

      // Smoothed state: x_smooth[k] = x_filtered[k] + C * (x_smooth[k+1] - x_predicted)
      const x_next_smooth = Matrix.columnVector(smoothedStates[k + 1]);
      const x_smooth = x_filtered.add(C.mmul(x_next_smooth.sub(x_predicted)));

      // Smoothed covariance: P_smooth[k] = P_filtered[k] + C * (P_smooth[k+1] - P_predicted) * C^T
      const P_next_smooth = new Matrix(smoothedCovariances[k + 1]);
      const P_smooth = P_filtered.add(
        C.mmul(P_next_smooth.sub(P_predicted)).mmul(C.transpose())
      );

      smoothedStates[k] = x_smooth.to1DArray();
      smoothedCovariances[k] = P_smooth.to2DArray();
    }

    return {
      states: smoothedStates,
      covariances: smoothedCovariances
    };
  }

  /**
   * Reset filter to initial state
   * @param {number[]} x0 - Initial state
   * @param {number[][]} P0 - Initial covariance
   */
  reset(x0 = null, P0 = null) {
    this.x = x0 ? Matrix.columnVector(x0) : Matrix.zeros(this.stateDim, 1);
    this.P = P0 ? new Matrix(P0) : Matrix.eye(this.stateDim);
    this.stateHistory = [];
    this.covarianceHistory = [];
  }

  /**
   * Get current state estimate
   * @returns {Object} State and covariance
   */
  getState() {
    return {
      state: this.x.to1DArray(),
      covariance: this.P.to2DArray()
    };
  }

  /**
   * Get state history
   * @returns {Object} State and covariance histories
   */
  getHistory() {
    return {
      states: this.stateHistory,
      covariances: this.covarianceHistory
    };
  }
}

export class ExtendedKalmanFilter {
  /**
   * Extended Kalman Filter for nonlinear systems
   * @param {number} stateDim - Dimension of state vector
   * @param {number} measurementDim - Dimension of measurement vector
   * @param {Function} f - State transition function x_k = f(x_{k-1})
   * @param {Function} h - Measurement function z_k = h(x_k)
   * @param {Function} F_jacobian - Jacobian of f
   * @param {Function} H_jacobian - Jacobian of h
   * @param {number[][]} Q - Process noise covariance
   * @param {number[][]} R - Measurement noise covariance
   * @param {number[]} x0 - Initial state estimate
   * @param {number[][]} P0 - Initial state covariance
   */
  constructor(stateDim, measurementDim, f, h, F_jacobian, H_jacobian, Q, R, x0 = null, P0 = null) {
    this.stateDim = stateDim;
    this.measurementDim = measurementDim;

    this.f = f; // Nonlinear state transition function
    this.h = h; // Nonlinear measurement function
    this.F_jacobian = F_jacobian; // Jacobian of f
    this.H_jacobian = H_jacobian; // Jacobian of h

    this.Q = new Matrix(Q);
    this.R = new Matrix(R);

    this.x = x0 ? Matrix.columnVector(x0) : Matrix.zeros(stateDim, 1);
    this.P = P0 ? new Matrix(P0) : Matrix.eye(stateDim);

    this.stateHistory = [];
    this.covarianceHistory = [];
  }

  /**
   * Predict step
   */
  predict() {
    const x_array = this.x.to1DArray();

    // Predict state using nonlinear function: x = f(x)
    const x_pred = this.f(x_array);
    this.x = Matrix.columnVector(x_pred);

    // Compute Jacobian F at current state
    const F = new Matrix(this.F_jacobian(x_array));

    // Predict covariance: P = F * P * F^T + Q
    this.P = F.mmul(this.P).mmul(F.transpose()).add(this.Q);

    return {
      state: this.x.to1DArray(),
      covariance: this.P.to2DArray()
    };
  }

  /**
   * Update step
   * @param {number[]} z - Measurement vector
   */
  update(z) {
    const x_array = this.x.to1DArray();
    const z_vector = Matrix.columnVector(z);

    // Predicted measurement: h(x)
    const h_x = Matrix.columnVector(this.h(x_array));

    // Compute Jacobian H at current state
    const H = new Matrix(this.H_jacobian(x_array));

    // Innovation: y = z - h(x)
    const y = z_vector.sub(h_x);

    // Innovation covariance: S = H * P * H^T + R
    const S = H.mmul(this.P).mmul(H.transpose()).add(this.R);

    // Kalman gain: K = P * H^T * S^(-1)
    const K = this.P.mmul(H.transpose()).mmul(S.inverse());

    // Update state: x = x + K * y
    this.x = this.x.add(K.mmul(y));

    // Update covariance: P = (I - K * H) * P
    const I = Matrix.eye(this.stateDim);
    this.P = I.sub(K.mmul(H)).mmul(this.P);

    // Store history
    this.stateHistory.push(this.x.to1DArray());
    this.covarianceHistory.push(this.P.to2DArray());

    return {
      state: this.x.to1DArray(),
      covariance: this.P.to2DArray(),
      innovation: y.to1DArray(),
      kalmanGain: K.to2DArray()
    };
  }

  /**
   * Run one complete filter cycle
   * @param {number[]} measurement - Measurement vector
   * @returns {Object} Filtered state and covariance
   */
  filter(measurement) {
    this.predict();
    return this.update(measurement);
  }

  /**
   * Batch filter multiple measurements
   * @param {number[][]} measurements - Array of measurement vectors
   * @returns {Object} Arrays of states and covariances
   */
  batchFilter(measurements) {
    const states = [];
    const covariances = [];

    for (const z of measurements) {
      const result = this.filter(z);
      states.push(result.state);
      covariances.push(result.covariance);
    }

    return { states, covariances };
  }

  /**
   * Reset filter
   * @param {number[]} x0 - Initial state
   * @param {number[][]} P0 - Initial covariance
   */
  reset(x0 = null, P0 = null) {
    this.x = x0 ? Matrix.columnVector(x0) : Matrix.zeros(this.stateDim, 1);
    this.P = P0 ? new Matrix(P0) : Matrix.eye(this.stateDim);
    this.stateHistory = [];
    this.covarianceHistory = [];
  }

  /**
   * Get current state
   * @returns {Object} State and covariance
   */
  getState() {
    return {
      state: this.x.to1DArray(),
      covariance: this.P.to2DArray()
    };
  }

  /**
   * Get history
   * @returns {Object} State and covariance histories
   */
  getHistory() {
    return {
      states: this.stateHistory,
      covariances: this.covarianceHistory
    };
  }
}

export default { KalmanFilter, ExtendedKalmanFilter };
