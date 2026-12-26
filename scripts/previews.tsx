// Generate static, text-free tensor diagrams so the home page never has to
// hydrate hundreds of SVG paths. Stage widths and head counts are schematic.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdirSync, writeFileSync } from "node:fs";
import { catalog } from "../src/lib/catalog";
import { softmax } from "../src/lib/operators/math";

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
type Point = [number, number];

function Link({ a: [x, y], b: [u, v], dash = false }: { a: Point; b: Point; dash?: boolean }) {
  const d = (u - x) * 0.56;
  return (
    <path
      d={`M${x} ${y} C${x + d} ${y} ${u - d} ${v} ${u} ${v}`}
      strokeWidth="1.25"
      stroke="currentColor"
      strokeOpacity=".78"
      strokeDasharray={dash ? "4 3" : undefined}
      fill="none"
    />
  );
}

function Matrix({
  x,
  y,
  w,
  h,
  n = 1,
  step = 8,
  cells = 0,
  dark = false,
  window = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  n?: number;
  step?: number;
  cells?: number;
  dark?: boolean;
  window?: number;
}) {
  const skew = 0.52,
    d = 4;
  const cell = w / cells;
  return (
    <g stroke="currentColor" strokeLinejoin="round">
      {seq(n).map((i) => (
        <g
          key={i}
          transform={`translate(${x - w / 2 + (i - (n - 1) / 2) * step} ${y - h / 2 + (w * skew) / 2})`}
        >
          <path
            d={`M0 0l${w} -${w * skew}l${d} 2v${h}l-${w} ${w * skew}l-${d} -2Z`}
            fill="white"
            fillOpacity=".72"
          />
          <path
            d={`M0 ${h}l${w} -${w * skew}v-${h}l${d} 2v${h}l-${w} ${w * skew}Z`}
            fill="currentColor"
            fillOpacity=".62"
          />
          <g transform="matrix(1 -.52 0 1 0 0)">
            <rect
              width={w}
              height={h}
              rx="1"
              fill={dark ? "url(#deep)" : "url(#face)"}
              fillOpacity={0.92 - i * 0.045}
            />
            {cells > 0 && i === n - 1 && (
              <>
                {window > 0 && (
                  <rect
                    x={cell}
                    y={cell}
                    width={window * cell}
                    height={window * cell}
                    fill="currentColor"
                    fillOpacity=".75"
                  />
                )}
                {seq(cells - 1).map((j) => (
                  <path
                    key={j}
                    d={`M${(j + 1) * cell} 0v${h}M0 ${((j + 1) * h) / cells}h${w}`}
                    stroke={dark ? "white" : "currentColor"}
                    opacity=".5"
                    strokeWidth=".7"
                  />
                ))}
              </>
            )}
            <rect width={w} height={h} rx="1" strokeWidth="1.15" fill="none" />
          </g>
        </g>
      ))}
    </g>
  );
}
function Token({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} stroke="currentColor" strokeWidth="1.2" fill="url(#deep)" />;
}

function Yolo() {
  const outputs: Point[] = [
    [300, 45],
    [300, 90],
    [300, 135],
  ];
  return (
    <>
      <Link a={[46, 99]} b={[237, 99]} />
      <path
        d="M115 95V49Q115 35 129 35H229Q242 35 242 49V67 M173 98V134Q173 145 185 145H225Q242 145 242 130V97"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeDasharray="4 3"
      />
      {outputs.map(([x, y], i) => (
        <g key={y}>
          <Link a={[241, 92]} b={[x, y]} />
          <Link a={[x, y]} b={[335, y]} />
          <Matrix x={x} y={y} w={23 - i * 4} h={27 - i * 4} n={2} step={6} dark />
          <Token x={337} y={y} />
        </g>
      ))}
      <Matrix x={53} y={101} w={40} h={77} cells={7} />
      <Matrix x={111} y={98} w={29} h={68} n={3} step={9} dark />
      <Matrix x={170} y={98} w={24} h={52} n={4} step={8} />
      <Matrix x={238} y={91} w={30} h={66} n={3} step={10} dark cells={4} />
    </>
  );
}

function Detr() {
  const tokens = seq(7).map((i) => 54 + i * 13);
  return (
    <>
      <Link a={[50, 96]} b={[300, 96]} />
      {tokens.map((y, i) => (
        <g key={i}>
          <Link a={[145, 68 + 8 * i]} b={[193, y]} />
          <Link a={[193, y]} b={[247, 65 + 8 * i]} />
          <Link a={[263, 66 + 8 * i]} b={[322, y]} />
          <Token x={193} y={y} r={3.3} />
          <rect x="316" y={y - 4.25} width="21" height="8.5" rx="2" stroke="currentColor" fill="url(#face)" />
        </g>
      ))}
      <Matrix x={56} y={101} w={36} h={63} cells={6} />
      <Matrix x={125} y={94} w={34} h={83} n={4} step={10} dark />
      <Matrix x={260} y={92} w={37} h={84} n={4} step={10} cells={5} />
      {seq(5).map((i) => (
        <g key={i}>
          <Link a={[182 + i * 9, 152]} b={[250, 125]} dash />
          <Token x={182 + i * 9} y={152} r={2.6} />
        </g>
      ))}
    </>
  );
}

function Deim() {
  return (
    <>
      {[58, 130].map((y, i) => (
        <g key={y}>
          <Link a={[49, 96]} b={[123, y]} />
          {[48, 92, 136].map((v) => (
            <Link key={v} a={[130, y]} b={[224, v]} dash={i === 1} />
          ))}
          <Matrix x={123} y={y} w={35} h={43} n={4} step={10} dark={!i} cells={4} />
        </g>
      ))}
      {[48, 92, 136].map((y, i) => (
        <g key={y}>
          <Link a={[224, y]} b={[305, 94]} />
          <Matrix x={222} y={y} w={22 - i * 3} h={27 - i * 3} n={3} step={7} dark={i === 1} />
        </g>
      ))}
      <Matrix x={52} y={99} w={34} h={62} cells={5} />
      <Matrix x={309} y={95} w={33} h={69} n={3} dark cells={4} />
    </>
  );
}

function Sppf() {
  return (
    <>
      <Link a={[43, 88]} b={[320, 88]} />
      {seq(4).map((i) => (
        <g key={i}>
          <Link a={[75 + i * 53, 125]} b={[288, 126 + i * 7]} dash />
          <Matrix x={75 + i * 53} y={90} w={33} h={68} cells={5} dark={i % 2 === 0} />
          <Token x={75 + i * 53} y={125} r={2.5} />
        </g>
      ))}
      <path d="M288 147H298V109" stroke="currentColor" fill="none" />
      <Matrix x={307} y={90} w={29} h={70} n={4} step={9} dark />
    </>
  );
}

function Encoder() {
  return (
    <>
      <Link a={[40, 97]} b={[340, 97]} />
      {[60, 203].map((x, i) => (
        <g key={x}>
          <path
            d={`M${x} 97v-51q0 -9 9 -9h96q9 0 9 9v51`}
            stroke="currentColor"
            strokeWidth="1.25"
            fill="none"
          />
          <Token x={x} y={97} r={3} />
          <Token x={x + 114} y={97} r={10} />
          <path d={`M${x + 109} 97h10m-5 -5v10`} stroke="white" strokeWidth="1.6" />
          <Matrix
            x={x + 54}
            y={97}
            w={i ? 36 : 26}
            h={i ? 77 : 62}
            n={i ? 2 : 4}
            step={11}
            dark={!i}
            cells={4}
          />
        </g>
      ))}
    </>
  );
}

function Attention() {
  return (
    <>
      {seq(3).map((i) => (
        <g key={i}>
          <Link a={[49, 96]} b={[117, 46 + 47 * i]} />
          <Link a={[117, 46 + 47 * i]} b={[229, 95]} />
          <Matrix x={117} y={46 + 47 * i} w={30} h={25} n={3} dark={i === 1} />
        </g>
      ))}
      <Matrix x={48} y={98} w={28} h={68} cells={4} />
      {seq(7).flatMap((i) =>
        seq(7).map((j) => (
          <path
            key={i * 7 + j}
            d={`M199 ${48 + i * 15}L281 ${48 + j * 15}`}
            stroke="currentColor"
            opacity={i === j ? 1 : 0.29}
          />
        )),
      )}
      {seq(7).map((i) => (
        <g key={i}>
          <Link a={[281, 48 + i * 15]} b={[329, 93]} />
          <Token x={199} y={48 + i * 15} />
          <Token x={281} y={48 + i * 15} />
        </g>
      ))}
      <Matrix x={326} y={93} w={20} h={48} n={2} dark />
    </>
  );
}

function WindowDiagram({ pool = false }: { pool?: boolean }) {
  return (
    <>
      <Matrix x={86} y={96} w={78} h={78} cells={6} window={pool ? 2 : 3} />
      <Link a={[110, 78]} b={[280, 76]} dash />
      <Link a={[109, 108]} b={[280, 93]} dash />
      {pool ? <Token x={190} y={91} r={12} /> : <Matrix x={190} y={92} w={45} h={45} cells={3} dark />}
      <Matrix x={289} y={93} w={58} h={58} cells={pool ? 3 : 4} window={1} />
    </>
  );
}

function Softmax() {
  const logits = [1, 0.2, 2, 3, 1.6, 0.5];
  const { probabilities } = softmax(logits, 1);
  return (
    <>
      {logits.map((v, i) => (
        <g key={i}>
          <rect
            x={52 + i * 17}
            y={135 - v * 30}
            width={13}
            height={v * 30}
            rx={2}
            fill="url(#face)"
            stroke="currentColor"
          />
          <rect
            x={225 + i * 17}
            y={135 - probabilities[i] * 180}
            width={13}
            height={probabilities[i] * 180}
            rx={2}
            fill="url(#deep)"
            stroke="currentColor"
          />
        </g>
      ))}
      <path d="M168 94h40m-6 -6l6 6l-6 6" stroke="currentColor" fill="none" strokeWidth="2" />
    </>
  );
}

const previews: Record<string, React.ReactNode> = {
  yolo: <Yolo />,
  detr: <Detr />,
  deimv2: <Deim />,
  encoder: <Encoder />,
  attention: <Attention />,
  sppf: <Sppf />,
  conv2d: <WindowDiagram />,
  maxpool: <WindowDiagram pool />,
  softmax: <Softmax />,
};

mkdirSync("public/diagrams", { recursive: true });
for (const { slug, color } of catalog) {
  const diagram = (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 180" color={color}>
      <defs>
        <linearGradient id="face" x2="1" y2="1">
          <stop stopColor="white" />
          <stop offset=".9" stopColor={color} stopOpacity=".48" />
        </linearGradient>
        <linearGradient id="deep" x2=".6" y2="1">
          <stop stopColor={color} stopOpacity=".4" />
          <stop offset="1" stopColor={color} />
        </linearGradient>
      </defs>
      {previews[slug] ?? <Matrix x={190} y={92} w={70} h={76} n={5} step={18} cells={6} />}
    </svg>
  );
  writeFileSync(`public/diagrams/${slug}.svg`, renderToStaticMarkup(diagram));
}
