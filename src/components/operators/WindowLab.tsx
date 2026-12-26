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
  const { padded, cells, rows, cols } = pool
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

      <div className={styles.equation}>
        <div className={styles.matrix}>
          <h3>
            输入特征图{" "}
            <span>
              {input.length}×{input.length}
            </span>
          </h3>
          <div className={styles.grid} style={grid(padded.length)}>
            {padded.map((line, y) =>
              line.map((value, x) => {
                const active = y >= top && y < top + size && x >= left && x < left + size;
                const border =
                  y < padding || x < padding || y >= padding + input.length || x >= padding + input.length;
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
          第 {row + 1} 行，第 {col + 1} 列 · {pool ? "取窗口最大值" : "逐项相乘后求和"}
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
          点击输出格子可定位输入窗口。
          {pool
            ? "每个通道分别取最大值，窗口大小和步长决定覆盖范围。"
            : "示例采用单通道、无偏置的互相关计算，卷积核按原方向滑动。"}
          {padding > 0 &&
            (pool ? "虚线格按负无穷处理，不会改变窗口内的最大值。" : "输入外围的虚线格表示补零。")}
        </p>
      </div>
    </section>
  );
}
