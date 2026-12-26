import { test } from "node:test";
import assert from "node:assert/strict";
import { conv2d, softmax, maxPool2d } from "./math.ts";

test("Conv2d uses the supplied weights without flipping the kernel", () => {
  const input = [
    [1, 2, 3, 4],
    [2, 3, 4, 5],
    [3, 4, 5, 6],
  ];
  const { cells } = conv2d(input, [
    [1, 0, -1],
    [1, 0, -1],
    [1, 0, -1],
  ]);
  assert.deepEqual(
    cells.map((cell) => cell.result),
    [-6, -6],
  );
  assert.equal(cells[1].values.length, 9);
  assert.equal(cells[1].values[8], 6);
});

test("Conv2d aligns border windows with zero padding and stride", () => {
  const { rows, cols, cells } = conv2d(
    [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ],
    [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    2,
    1,
  );
  assert.equal(rows, 2);
  assert.equal(cols, 2);
  assert.deepEqual(
    cells.map((cell) => cell.result),
    [12, 16, 24, 28],
  );
});

test("Conv2d 1×1 applies a pointwise weight and drops incomplete strides", () => {
  const result = conv2d(
    [
      [1, 2, 3, 4],
      [5, 6, 7, 8],
    ],
    [[2]],
    2,
  );
  assert.deepEqual(
    result.cells.map((cell) => cell.result),
    [2, 6],
  );
});

test("Softmax is stable, shift-invariant and normalized", () => {
  const { probabilities } = softmax([1001, 1000, 999], 1);
  assert.deepEqual(probabilities, softmax([1, 0, -1], 1).probabilities);
  assert.ok(Math.abs(probabilities[0] - 0.66524096) < 1e-8);
  assert.ok(Math.abs(probabilities.reduce((a, b) => a + b) - 1) < 1e-12);
});

test("Softmax respects ties and temperature", () => {
  assert.deepEqual(softmax([-4, -4], 3).probabilities, [0.5, 0.5]);
  assert.ok(softmax([2, 0], 0.5).probabilities[0] > softmax([2, 0], 1).probabilities[0]);
  assert.throws(() => softmax([1, 2], 0), RangeError);
});

test("MaxPool2d keeps border maxima negative with implicit padding", () => {
  const { cells } = maxPool2d(
    [
      [-4, -3],
      [-2, -1],
    ],
    3,
    1,
    1,
  );
  assert.deepEqual(
    cells.map((cell) => cell.result),
    [-1, -1, -1, -1],
  );
  assert.equal(cells[0].values[0], -Infinity);
});

test("MaxPool2d skips partial windows and preserves shape with SPPF parameters", () => {
  const input = [
    [1, 5, 2],
    [4, 0, 3],
    [3, 2, 6],
  ];
  const pooled = maxPool2d(input, 2);
  assert.deepEqual(
    pooled.cells.map((cell) => cell.result),
    [5],
  );
  const sppf = maxPool2d(input, 5, 1, 2);
  assert.equal(sppf.rows, 3);
  assert.equal(sppf.cols, 3);
  assert.ok(sppf.cells.every((cell) => cell.result === 6));
});
