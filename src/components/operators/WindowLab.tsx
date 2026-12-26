"use client";

import { useEffect, useState } from "react";
import { conv2d, maxPool2d } from "../../lib/operators/math";
import styles from "./Lab.module.css";

type ConvPreset = { id?: string; name: string; kernel: number[][] };
type PoolPreset = { id?: string; name: string; size: number; stride: number; padding: number };
type Props = { input: number[][]; presets: ConvPreset[] | PoolPreset[] };

function grid(size: number) {
  return { gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, maxWidth: size * 44 };
}

function display(value: number) {
  return value === -Infinity ? "−∞" : value;
}

export default function WindowLab({ input, presets }: Props) {
  const initial = presets[0];
  const [presetIndex, setPresetIndex] = useState(0);
  const [stride, setStride] = useState("stride" in initial ? initial.stride : 1);
  const [padding, setPadding] = useState("padding" in initial ? initial.padding : 0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const preset = presets[presetIndex];
  const pool = "size" in preset;
  const size = pool ? preset.size : preset.kernel.length;
  const { padded, cells, rows, cols, horizontal, vertical } = pool
    ? maxPool2d(input, size, stride, padding)
    : conv2d(input, preset.kernel, stride, padding);
  const { row, col, values, result } = cells[step];
  const top = row * stride;
  const left = col * stride;
  const last = step === cells.length - 1;
  const weights = pool ? values : preset.kernel.flat();

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === cells.length - 1) setPlaying(false);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [playing, cells.length, step]);

  function jump(index: number) {
    setPlaying(false);
    setStep(index);
  }

  function configure(index: number) {
    const next = presets[index];
    jump(0);
    setPresetIndex(index);
    if ("size" in next) {
      setStride(next.stride);
      setPadding(next.padding);
    }
  }

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("preset");
    const index = presets.findIndex((item) => item.id === id);
    if (index >= 0) configure(index);
  }, [presets]);

  function reset() {
    configure(0);
    if (!pool) {
      setStride(1);
      setPadding(0);
    }
  }

  return (
    <section className={styles.lab} aria-label={pool ? "最大池化实验" : "二维卷积实验"}>
      <div className={styles.toolbar}>
        <label>
          {pool ? "窗口" : "卷积核"}
          <select value={presetIndex} onChange={(event) => configure(Number(event.target.value))}>
            {presets.map(({ name }, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          步长
          <select
            value={stride}
            onChange={(event) => {
              jump(0);
              setStride(Number(event.target.value));
            }}
          >
            <option>1</option>
            <option>2</option>
          </select>
        </label>
        <label>
          {pool ? "填充" : "零填充"}
          <select
            value={padding}
            onChange={(event) => {
              jump(0);
              setPadding(Number(event.target.value));
            }}
          >
            <option>0</option>
            <option>1</option>
            {size === 5 && <option>2</option>}
          </select>
        </label>
        <button type="button" className={styles.reset} onClick={reset}>
          重置
        </button>
      </div>

      <dl className={styles.dimensions} aria-live="polite">
        <div>
          <dt>原图</dt>
          <dd>
            {vertical.length}×{horizontal.length}
          </dd>
        </div>
        <div>
          <dt>填充后</dt>
          <dd>
            {vertical.paddedLength}×{horizontal.paddedLength}
          </dd>
        </div>
        <div>
          <dt>窗口 / 步长</dt>
          <dd>
            {size}×{size} / {stride}
          </dd>
        </div>
        <div>
          <dt>输出</dt>
          <dd>
            {rows}×{cols}
          </dd>
        </div>
      </dl>

      <div className={styles.equation}>
        <div className={styles.matrix}>
          <h3>
            {padding ? "填充后输入" : "输入特征图"}{" "}
            <span>
              {vertical.paddedLength}×{horizontal.paddedLength}
            </span>
          </h3>
          <div className={styles.grid} style={grid(horizontal.paddedLength)}>
            {padded.map((line, y) =>
              line.map((value, x) => {
                const active = y >= top && y < top + size && x >= left && x < left + size;
                const border =
                  y < padding ||
                  x < padding ||
                  y >= padding + input.length ||
                  x >= padding + horizontal.length;
                return (
                  <span
                    key={`${y}-${x}`}
                    data-active={active}
                    data-padding={border}
                    data-max={active && pool && value === result}
                    style={{ gridRow: y + 1, gridColumn: x + 1 }}
                  >
                    {display(value)}
                  </span>
                );
              }),
            )}
            <div
              className={styles.window}
              style={{
                gridRow: `${top + 1} / span ${size}`,
                gridColumn: `${left + 1} / span ${size}`,
              }}
            />
          </div>
        </div>

        <span className={styles.sign} aria-hidden="true">
          {pool ? "→" : "∗"}
        </span>

        <div className={styles.matrix}>
          <h3>
            {pool ? "当前窗口" : "卷积核"}{" "}
            <span>
              {size}×{size}
            </span>
          </h3>
          <div className={styles.grid} style={grid(size)}>
            {weights.map((value, index) => (
              <b key={index} data-max={pool && value === result}>
                {display(value)}
              </b>
            ))}
          </div>
        </div>

        <span className={styles.sign} aria-hidden="true">
          {pool ? "→" : "="}
        </span>

        <div className={styles.matrix}>
          <h3>
            输出特征图{" "}
            <span>
              {rows}×{cols}
            </span>
          </h3>
          <div className={styles.grid} style={grid(cols)}>
            {cells.map((cell, index) => (
              <button
                key={index}
                type="button"
                aria-pressed={index === step}
                onClick={() => jump(index)}
                aria-label={`第 ${cell.row + 1} 行，第 ${cell.col + 1} 列，值为 ${cell.result}`}
              >
                {cell.result}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.controls}>
          <button type="button" onClick={() => jump(step - 1)} disabled={step === 0}>
            上一步
          </button>
          <button
            type="button"
            className={styles.play}
            disabled={cells.length === 1}
            onClick={() => {
              if (last) setStep(0);
              setPlaying(!playing);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M3 1l11 7-11 7z"} />
            </svg>
            {playing ? "暂停" : last && cells.length > 1 ? "重播" : "播放"}
          </button>
          <button type="button" onClick={() => jump(step + 1)} disabled={last}>
            下一步
          </button>
          <span>
            {step + 1} / {cells.length}
          </span>
        </div>
      </div>

      <div className={styles.explanation}>
        <h3>
          输出第 {row + 1} 行，第 {col + 1} 列 · {pool ? "取窗口最大值" : "逐项相乘后求和"}
        </h3>
        <div className={styles.formula} aria-live="polite">
          {pool ? (
            <strong>max({values.map(display).join(", ")})</strong>
          ) : (
            values.map((value, index) => (
              <span key={index}>
                {index > 0 && <i> + </i>}
                <strong>{value}</strong> ×{" "}
                <b>{weights[index] < 0 ? `(${weights[index]})` : weights[index]}</b>
              </span>
            ))
          )}
          <span>
            = <em>{result}</em>
          </span>
        </div>
        <p>
          蓝框左上角在{padding ? "填充后" : ""}输入的第 {top + 1} 行、第 {left + 1} 列。
          {cells.length > 1 && "点击其他输出格可移动蓝框。"}
          {pool
            ? "每个通道分别取最大值，窗口大小和步长决定覆盖范围。"
            : "示例采用单通道、无偏置的互相关计算，卷积核按原方向滑动。"}
          {padding > 0 &&
            (pool ? "虚线格按负无穷处理，不会改变窗口内的最大值。" : "输入外围的虚线格表示补零。")}
        </p>
      </div>
      <div className={styles.explanation}>
        <h3>
          为什么输出是 {rows}×{cols}？
        </h3>
        <p>
          高和宽分别计算。
          {padding ? (
            <>
              上下左右各补 {padding} 格，每条边长增加 {2 * padding} 格。
            </>
          ) : (
            "当前没有填充，直接在原图上滑动窗口。"
          )}
          ⌊ ⌋ 表示向下取整，只计算能走完的步数。
        </p>
        <p className={styles.rule}>输出边长 = ⌊(原边长 + 2 × 填充 − 窗口边长) ÷ 步长⌋ + 1</p>
        {(vertical.length === horizontal.length
          ? [["高和宽", horizontal] as const]
          : [["高", vertical] as const, ["宽", horizontal] as const]
        ).map(([label, axis]) => (
          <div key={label} className={styles.axis}>
            <strong>
              {label} = ⌊({axis.paddedLength} − {size}) ÷ {stride}⌋ + 1 = {axis.output}
            </strong>
            <p>
              {axis.travel === 0 ? (
                "窗口边长刚好等于可用边长，不能再移动，起点就是唯一的位置。"
              ) : (
                <>
                  窗口先占 {size} 格，还能移动 {axis.travel} 格。每步走 {stride} 格，能走 {axis.moves} 步。
                  {axis.remainder > 0 && <>剩下 {axis.remainder} 格不够再走一步，因此向下取整。</>}
                  加上起点，共有 {axis.output} 个位置。
                </>
              )}
            </p>
          </div>
        ))}
        <p>
          每个窗口产生一个数，{rows} 行 × {cols} 列共得到 {cells.length} 个数。
          {stride === 1 &&
            padding > 0 &&
            size === padding * 2 + 1 &&
            "两端补的格数正好抵消窗口占用的额外格数，所以输出和原图一样大。"}
          {size === 1 && padding > 0 && "1×1 卷积核可以完全落在补零区，这些位置的输出也是 0。"}
          {stride > size && "步长大于窗口边长，相邻窗口之间会跳过一些输入格。"}
        </p>
      </div>
    </section>
  );
}
