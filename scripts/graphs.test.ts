import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { catalog, getEntry, matches } from "../src/lib/catalog";
import { graphs, relatedTo, targets } from "../src/lib/architecture/registry";
import { createYoloGraph } from "../src/lib/architecture/models/yolo";
import type { ArchitectureGraph } from "../src/lib/architecture/types";

test("catalog paths, search terms and downstream links", () => {
  assert.equal(new Set(catalog.map((item) => item.slug)).size, catalog.length);
  for (const item of catalog) {
    assert.match(item.href, /^\/(models|modules|operators)\/[a-z0-9-]+\/$/);
    assert.ok(matches(item, item.name));
    if (item.kind !== "operators" && item.slug !== "yolo") assert.ok(graphs[item.slug]);
    for (const id of targets(item.slug)) {
      const target = getEntry(id);
      assert.ok(target);
      assert.ok(relatedTo(target).includes(item));
    }
  }
  assert.ok(matches(getEntry("encoder")!, "DETR  编码器"));
  assert.ok(!matches(getEntry("sppf")!, "DETR"));
});

function validate(graph: ArchitectureGraph) {
  const all = new Map(graph.nodes.map((node) => [node.id, node]));
  const edges = new Map(graph.edges.map((edge) => [edge.id, edge]));
  assert.equal(all.size, graph.nodes.length);
  assert.equal(edges.size, graph.edges.length);
  const covered = new Set<string>();
  const connected = new Set<string>();
  for (const mode of ["inference", "training"] as const) {
    const view = graph.views[mode];
    const ids = new Set(view.nodeIds);
    assert.equal(ids.size, view.nodeIds.length);
    const initial = graph.defaultSelection?.[mode];
    if (initial) assert.ok(ids.has(initial));
    for (const [index, id] of view.nodeIds.entries()) {
      const node = all.get(id);
      assert.ok(node, id);
      if (mode === "inference") assert.equal(node.section, "forward");
      if (node.explore) assert.ok(getEntry(node.explore), node.explore);
      const box = graph.layout[id];
      assert.ok(
        box &&
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= view.canvas.width &&
          box.y + box.height <= view.canvas.height,
        id,
      );
      for (const other of view.nodeIds.slice(0, index)) {
        const b = graph.layout[other];
        assert.ok(
          box.x + box.width <= b.x ||
            b.x + b.width <= box.x ||
            box.y + box.height <= b.y ||
            b.y + b.height <= box.y,
          `${id} overlaps ${other}`,
        );
      }
      covered.add(id);
    }
    for (const id of view.edgeIds) {
      const edge = edges.get(id);
      assert.ok(edge && ids.has(edge.from) && ids.has(edge.to), id);
      connected.add(id);
    }
  }
  assert.equal(covered.size, all.size);
  assert.equal(connected.size, edges.size);
}

for (const graph of Object.values(graphs)) test(graph.id, () => validate(graph));

test("YOLO overview uses the same resolved layers as the detailed graph", () => {
  const context = { window: {} as Window & typeof globalThis & Record<string, any> };
  runInNewContext(readFileSync("public/yolo11-arch/versions.js", "utf8"), context);
  const { YOLO_SHARED, YOLO_VERSIONS } = context.window;
  assert.deepEqual(Object.keys(YOLO_VERSIONS), ["v5", "v8", "v11", "v26"]);
  for (const key of Object.keys(YOLO_VERSIONS)) {
    const version = YOLO_VERSIONS[key];
    for (const scale of ["n", "s", "m", "l", "x"]) {
      const layers = YOLO_SHARED.resolveLayers(version, scale);
      const graph = createYoloGraph({ ...version, layers });
      validate(graph);
      for (const [i, from] of layers.at(-1).from.entries()) {
        const node = graph.nodes.find((node) => node.id === "detect" + (i + 3))!;
        assert.equal(node.inputs?.[0].name, "Layer " + from);
        assert.equal(node.inputs?.[0].shape[1], layers[from].channels);
        assert.deepEqual(node.outputs?.[0].shape, ["B", key === "v26" ? 84 : 144, 80 / 2 ** i, 80 / 2 ** i]);
      }
      if (key === "v11" && scale === "n") assert.equal(layers[9].outShape, "20×20×256");
    }
  }
});

import { nodeIndex } from "../src/lib/nodeIndex";
import { matchingNodes } from "../src/lib/catalog";

test("node search resolves bilingual names, training mode and versioned layer links", () => {
  const find = (slug: string, query: string) =>
    matchingNodes(getEntry(slug)!, nodeIndex[slug], query)[0]?.href;
  for (const term of ["目标查询", "Object Queries", "detr object queries", "object_queries"]) {
    assert.equal(find("detr", term), "/models/detr/?node=queries");
  }
  assert.equal(find("deimv2", "去噪查询"), "/models/deimv2/?mode=training&node=dn-query");
  assert.equal(find("yolo", "C2f"), "/models/yolo/?version=v8&view=layers&node=2");
  assert.equal(find("encoder", "多头注意力"), "/modules/encoder/?node=attention");
  assert.equal(find("detr", "不存在"), undefined);
  for (const graph of Object.values(graphs))
    for (const n of graph.nodes) assert.ok(n.purpose && n.alias, n.id);
});
