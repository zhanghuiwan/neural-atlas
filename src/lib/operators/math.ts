function windowAxis(length: number, size: number, stride: number, padding: number) {
  const paddedLength = length + 2 * padding;
  const travel = paddedLength - size;
  if (travel < 0) throw new RangeError("窗口不能大于填充后的输入");
  const moves = Math.floor(travel / stride);
  return { length, paddedLength, travel, moves, remainder: travel % stride, output: moves + 1 };
}

/** Enumerate square windows in output order for a single channel, dilation = 1. */
function slide(
  input: number[][],
  size: number,
  stride: number,
  padding: number,
  fill: number,
  reduce: (values: number[]) => number,
) {
  if (![size, stride, padding].every(Number.isInteger) || size < 1 || stride < 1 || padding < 0) {
    throw new RangeError("窗口和步长必须是正整数，填充必须是非负整数");
  }
  const vertical = windowAxis(input.length, size, stride, padding);
  const horizontal = windowAxis(input[0].length, size, stride, padding);
  const { paddedLength: height, output: rows } = vertical;
  const { paddedLength: width, output: cols } = horizontal;
  const padded = Array.from({ length: height }, (_, row) =>
    Array.from({ length: width }, (_, col) => input[row - padding]?.[col - padding] ?? fill),
  );
  const cells = Array.from({ length: rows * cols }, (_, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const values = Array.from(
      { length: size * size },
      (_, i) => padded[row * stride + Math.floor(i / size)][col * stride + (i % size)],
    );
    return { row, col, values, result: reduce(values) };
  });
  return { padded, rows, cols, cells, horizontal, vertical };
}

export function conv2d(input: number[][], kernel: number[][], stride = 1, padding = 0) {
  const weights = kernel.flat();
  return slide(input, kernel.length, stride, padding, 0, (values) =>
    values.reduce((total, value, i) => total + value * weights[i], 0),
  );
}

export function maxPool2d(input: number[][], size: number, stride = size, padding = 0) {
  return slide(input, size, stride, padding, -Infinity, (values) => Math.max(...values));
}

/** Shift all logits equally so that no exponent exceeds zero. */
export function softmax(logits: number[], temperature: number) {
  if (temperature <= 0 || !Number.isFinite(temperature)) throw new RangeError("温度必须是有限正数");
  const max = Math.max(...logits);
  const scaled = logits.map((value) => (value - max) / temperature);
  const weights = scaled.map((value) => Math.exp(value));
  const sum = weights.reduce((total, weight) => total + weight, 0);
  const probabilities = weights.map((weight) => weight / sum);
  return { max, scaled, weights, sum, probabilities };
}
