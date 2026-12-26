"use client";

import { useState } from "react";
import { softmax } from "../../lib/operators/math";
import styles from "./Lab.module.css";

const initial = [2.5, 1.5, 0.5, -0.5];
const labels = ["A", "B", "C", "D"];

function format(value: number) {
  return value > 0 && value < 0.001 ? value.toExponential(2) : value.toFixed(3);
}

function percent(value: number, precise = false) {
  const probability = value * 100;
  if (probability < 0.01) return precise ? probability.toExponential(2) + "%" : "<0.01%";
  if (!precise && probability > 99.99) return ">99.99%";
  return probability.toFixed(2) + "%";
}

function signed(value: number) {
  return value < 0 ? `(${value.toFixed(1)})` : value.toFixed(1);
}

export default function SoftmaxLab() {
  const [logits, setLogits] = useState(initial);
  const [temperature, setTemperature] = useState(1);
  const [selected, setSelected] = useState(0);
  const { max, scaled, weights, sum, probabilities } = softmax(logits, temperature);

  return (
    <section className={styles.lab} aria-label="Softmax 概率分布实验">
      <div className={styles.toolbar}>
        <label className={styles.temperature}>
          温度 T
          <input
            type="range"
            min="0.2"
            max="3"
            step="0.1"
            value={temperature}
            onChange={(event) => setTemperature(Number(event.target.value))}
          />
          <span>{temperature.toFixed(1)}</span>
        </label>
        <button type="button" onClick={() => setLogits(initial.map(() => 0))}>
          全部置零
        </button>
        <button
          type="button"
          onClick={() => {
            setTemperature(1);
            setLogits(initial);
            setSelected(0);
          }}
        >
          重置
        </button>
      </div>

      <div className={styles.distribution}>
        <div className={styles.columns}>
          <h3>
            输入分数 <span>logits</span>
          </h3>
          <h3>
            平移与缩放 <span>x</span>
          </h3>
          <h3>
            指数权重{" "}
            <span>
              e<sup>x</sup>
            </span>
          </h3>
          <h3>
            输出概率 <span>p</span>
          </h3>
        </div>
        {logits.map((logit, index) => (
          <div className={styles.entry} key={index} data-selected={index === selected}>
            <label>
              <strong>{labels[index]}</strong>
              <input
                type="range"
                min="-4"
                max="4"
                step="0.1"
                value={logit}
                aria-label={`类别 ${labels[index]} 的输入分数`}
                onFocus={() => setSelected(index)}
                onChange={(event) => {
                  setSelected(index);
                  const value = Number(event.target.value);
                  setLogits(logits.map((current, i) => (i === index ? value : current)));
                }}
              />
              <span>{logit.toFixed(1)}</span>
            </label>
            <div>
              <small>缩放后 </small>
              {scaled[index].toFixed(2)}
            </div>
            <div>
              <small>权重 </small>
              {format(weights[index])}
            </div>
            <div className={styles.probability}>
              <div className={styles.track}>
                <div style={{ width: `${probabilities[index] * 100}%` }} />
              </div>
              <strong>{percent(probabilities[index])}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.explanation}>
        <h3>类别 {labels[selected]} · 计算过程</h3>
        <div className={styles.formula}>
          <span>
            x = ({logits[selected].toFixed(1)} − {signed(max)}) / {temperature.toFixed(1)} ≈{" "}
            <strong>{scaled[selected].toFixed(2)}</strong>
          </span>
          <span>
            e<sup>x</sup> ≈ <b>{format(weights[selected])}</b>
          </span>
          <span>
            p ≈ <b>{format(weights[selected])}</b> / {format(sum)} ≈{" "}
            <em>{percent(probabilities[selected], true)}</em>
          </span>
        </div>
        <p>
          各分数先减去最大值以避免指数溢出，再除以温度。每个指数权重除以权重总和后，所有类别的概率之和为 1。
          温度越高，分布越接近均匀。
        </p>
      </div>
    </section>
  );
}
