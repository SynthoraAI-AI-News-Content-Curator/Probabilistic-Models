/**
 * Gaussian Process Examples
 * Demonstrates GP regression and Kalman filtering
 */

import { GaussianProcess, Kernels, KalmanFilter, ExtendedKalmanFilter } from '../../src/index.js';

console.log('=== Gaussian Process & Kalman Filter Examples ===\n');

// ============================================================================
// Example 1: Gaussian Process Regression (1D)
// ============================================================================
console.log('1. Gaussian Process Regression (1D)');
console.log('------------------------------------');

// Training data: noisy sine function
const X_train_1d = [[0], [1], [2], [3], [4], [5], [6], [7], [8], [9]];
const y_train_1d = X_train_1d.map(x => Math.sin(x[0]) + (Math.random() - 0.5) * 0.1);

console.log('Training data (x, y):');
X_train_1d.forEach((x, i) => {
  console.log(`  (${x[0].toFixed(1)}, ${y_train_1d[i].toFixed(3)})`);
});

// Create and train GP
const gp = new GaussianProcess(Kernels.RBF, 0.01);
gp.setHyperparameters(1.0, 1.0);
gp.fit(X_train_1d, y_train_1d);

// Make predictions
const X_test_1d = [[0.5], [1.5], [2.5], [5.5], [7.5], [9.5]];
const { mean, uncertainty } = gp.predict(X_test_1d, true); // returnStd = true

console.log('\nPredictions (x, mean, std):');
X_test_1d.forEach((x, i) => {
  console.log(`  (${x[0].toFixed(1)}, ${mean[i].toFixed(3)}, ${uncertainty[i].toFixed(3)})`);
});

// Log marginal likelihood
const lml = gp.logMarginalLikelihood();
console.log(`\nLog marginal likelihood: ${lml.toFixed(4)}`);

console.log('\n');

// ============================================================================
// Example 2: GP with Different Kernels
// ============================================================================
console.log('2. Comparing Different Kernels');
console.log('-------------------------------');

// Test data
const X_test_kernels = [[1], [2], [3], [4], [5]];

const kernelTypes = [
  { name: 'RBF', kernel: Kernels.RBF },
  { name: 'Matern 3/2', kernel: Kernels.Matern32 },
  { name: 'Matern 5/2', kernel: Kernels.Matern52 }
];

console.log('Predictions at x=3 with different kernels:');
kernelTypes.forEach(({ name, kernel }) => {
  const gp_kernel = new GaussianProcess(kernel, 0.01);
  gp_kernel.setHyperparameters(1.0, 1.0);
  gp_kernel.fit(X_train_1d, y_train_1d);

  const { mean } = gp_kernel.predict([[3]], false);
  console.log(`  ${name}: ${mean[0].toFixed(4)}`);
});

console.log('\n');

// ============================================================================
// Example 3: Hyperparameter Optimization
// ============================================================================
console.log('3. Hyperparameter Optimization');
console.log('-------------------------------');

const gp_opt = new GaussianProcess(Kernels.RBF, 0.01);

console.log('Optimizing hyperparameters...');
const bestParams = gp_opt.optimizeHyperparameters(
  X_train_1d,
  y_train_1d,
  [0.1, 0.5, 1.0, 2.0, 5.0],  // length scales to try
  [0.5, 1.0, 2.0]              // variances to try
);

console.log(`Best length scale: ${bestParams.lengthScale}`);
console.log(`Best variance: ${bestParams.variance}`);
console.log(`Best log marginal likelihood: ${bestParams.logMarginalLikelihood.toFixed(4)}`);

console.log('\n');

// ============================================================================
// Example 4: 2D Gaussian Process Regression
// ============================================================================
console.log('4. Gaussian Process Regression (2D)');
console.log('------------------------------------');

// Training data: 2D function z = x^2 + y^2
const X_train_2d = [
  [0, 0], [0, 1], [0, 2],
  [1, 0], [1, 1], [1, 2],
  [2, 0], [2, 1], [2, 2]
];

const y_train_2d = X_train_2d.map(([x, y]) => x ** 2 + y ** 2 + (Math.random() - 0.5) * 0.2);

const gp2d = new GaussianProcess(Kernels.RBF, 0.01);
gp2d.setHyperparameters(1.0, 1.0);
gp2d.fit(X_train_2d, y_train_2d);

// Test predictions
const X_test_2d = [[0.5, 0.5], [1.5, 1.5], [0.5, 1.5]];
const result2d = gp2d.predict(X_test_2d, true);

console.log('2D Predictions ([x, y], mean, std):');
X_test_2d.forEach((x, i) => {
  console.log(`  ([${x[0]}, ${x[1]}], ${result2d.mean[i].toFixed(3)}, ${result2d.uncertainty[i].toFixed(3)})`);
});

console.log('\n');

// ============================================================================
// Example 5: Kalman Filter - Position Tracking
// ============================================================================
console.log('5. Kalman Filter - Position Tracking');
console.log('--------------------------------------');

// State: [position, velocity]
// Measurement: [position]

const dt = 1.0; // Time step

// State transition matrix (constant velocity model)
const F = [
  [1, dt],  // position = position + velocity * dt
  [0, 1]    // velocity = velocity
];

// Measurement matrix (we only observe position)
const H = [
  [1, 0]
];

// Process noise covariance
const Q = [
  [0.01, 0],
  [0, 0.01]
];

// Measurement noise covariance
const R = [[0.1]];

// Initial state: position=0, velocity=1
const x0 = [0, 1];
const P0 = [
  [1, 0],
  [0, 1]
];

const kf = new KalmanFilter(2, 1, F, H, Q, R, x0, P0);

// Generate noisy measurements (true position with noise)
const true_trajectory = [];
const measurements = [];
let true_pos = 0;
let true_vel = 1;

for (let t = 0; t < 10; t++) {
  true_pos += true_vel * dt;
  true_trajectory.push(true_pos);

  // Add measurement noise
  const noisy_measurement = true_pos + (Math.random() - 0.5) * 0.6;
  measurements.push([noisy_measurement]);
}

console.log('True positions:', true_trajectory.map(p => p.toFixed(2)).join(', '));
console.log('Measurements:', measurements.map(m => m[0].toFixed(2)).join(', '));

// Run Kalman filter
const { states, covariances } = kf.batchFilter(measurements);

const filtered_positions = states.map(s => s[0]);
const filtered_velocities = states.map(s => s[1]);

console.log('Filtered positions:', filtered_positions.map(p => p.toFixed(2)).join(', '));
console.log('Filtered velocities:', filtered_velocities.map(v => v.toFixed(2)).join(', '));

// Calculate estimation error
const position_errors = true_trajectory.map((true_val, i) =>
  Math.abs(true_val - filtered_positions[i])
);
const mean_error = position_errors.reduce((sum, e) => sum + e, 0) / position_errors.length;
console.log(`Mean absolute error: ${mean_error.toFixed(4)}`);

console.log('\n');

// ============================================================================
// Example 6: Kalman Filter Smoothing
// ============================================================================
console.log('6. Kalman Filter with RTS Smoother');
console.log('-----------------------------------');

// Reset filter
kf.reset(x0, P0);

// Run smoother
const smoothed = kf.smooth(measurements);

const smoothed_positions = smoothed.states.map(s => s[0]);

console.log('Smoothed positions:', smoothed_positions.map(p => p.toFixed(2)).join(', '));

// Compare filtering vs smoothing
console.log('\nComparison at t=5:');
console.log(`  True position: ${true_trajectory[5].toFixed(3)}`);
console.log(`  Measurement: ${measurements[5][0].toFixed(3)}`);
console.log(`  Filtered: ${filtered_positions[5].toFixed(3)}`);
console.log(`  Smoothed: ${smoothed_positions[5].toFixed(3)}`);

console.log('\n');

// ============================================================================
// Example 7: Extended Kalman Filter - Nonlinear Tracking
// ============================================================================
console.log('7. Extended Kalman Filter - Polar to Cartesian');
console.log('------------------------------------------------');

// State: [x, y, vx, vy] (Cartesian coordinates)
// Measurement: [range, bearing] (Polar coordinates)

// Nonlinear state transition (constant velocity)
const f_ekf = (x) => [
  x[0] + x[2] * dt,  // x = x + vx * dt
  x[1] + x[3] * dt,  // y = y + vy * dt
  x[2],               // vx = vx
  x[3]                // vy = vy
];

// Nonlinear measurement function
const h_ekf = (x) => {
  const range = Math.sqrt(x[0] ** 2 + x[1] ** 2);
  const bearing = Math.atan2(x[1], x[0]);
  return [range, bearing];
};

// Jacobian of f
const F_jacobian = (x) => [
  [1, 0, dt, 0],
  [0, 1, 0, dt],
  [0, 0, 1, 0],
  [0, 0, 0, 1]
];

// Jacobian of h
const H_jacobian = (x) => {
  const r2 = x[0] ** 2 + x[1] ** 2;
  const r = Math.sqrt(r2);
  return [
    [x[0] / r, x[1] / r, 0, 0],
    [-x[1] / r2, x[0] / r2, 0, 0]
  ];
};

const Q_ekf = [
  [0.01, 0, 0, 0],
  [0, 0.01, 0, 0],
  [0, 0, 0.01, 0],
  [0, 0, 0, 0.01]
];

const R_ekf = [
  [0.1, 0],
  [0, 0.01]
];

const x0_ekf = [10, 0, 0, 2]; // Start at (10, 0) moving in +y direction
const P0_ekf = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1]
];

const ekf = new ExtendedKalmanFilter(4, 2, f_ekf, h_ekf, F_jacobian, H_jacobian, Q_ekf, R_ekf, x0_ekf, P0_ekf);

// Simulate true trajectory and measurements
const ekf_measurements = [];
let x_true = 10, y_true = 0, vx_true = 0, vy_true = 2;

console.log('True trajectory (x, y):');
for (let t = 0; t < 5; t++) {
  x_true += vx_true * dt;
  y_true += vy_true * dt;

  const true_range = Math.sqrt(x_true ** 2 + y_true ** 2);
  const true_bearing = Math.atan2(y_true, x_true);

  // Add noise
  const meas_range = true_range + (Math.random() - 0.5) * 0.6;
  const meas_bearing = true_bearing + (Math.random() - 0.5) * 0.04;

  ekf_measurements.push([meas_range, meas_bearing]);

  console.log(`  t=${t}: (${x_true.toFixed(2)}, ${y_true.toFixed(2)})`);
}

// Run EKF
const ekf_result = ekf.batchFilter(ekf_measurements);

console.log('\nEstimated trajectory (x, y):');
ekf_result.states.forEach((state, t) => {
  console.log(`  t=${t}: (${state[0].toFixed(2)}, ${state[1].toFixed(2)})`);
});

console.log('\n=== Examples Complete ===');
