// Read only on the server during static export. Send the catalog names and URLs, not the graphs.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { graphs } from "./architecture/registry";
import { createYoloGraph, type YoloSnapshot } from "./architecture/models/yolo";
import { getEntry, type NodeHit } from "./catalog";

function indexNodes() {
  const index: Record<string, NodeHit[]> = {};
  const snapshot = {} as {
    YOLO_VERSIONS: Record<string, YoloSnapshot>;
    YOLO_SHARED: { resolveLayers: (v: YoloSnapshot, size: string) => YoloSnapshot["layers"] };
  };
  runInNewContext(readFileSync("public/yolo11-arch/versions.js", "utf8"), { window: snapshot });
  const versions = snapshot.YOLO_VERSIONS;
  const yolo = createYoloGraph({
    ...versions.v11,
    layers: snapshot.YOLO_SHARED.resolveLayers(versions.v11, "n"),
  });
  for (const [slug, g] of Object.entries({ ...graphs, yolo })) {
    const base = getEntry(slug)!.href;
    index[slug] = g.nodes.map((n) => {
      const training = !g.views.inference.nodeIds.includes(n.id);
      const query = new URLSearchParams();
      if (training) query.set("mode", "training");
      query.set("node", n.id);
      return {
        title: n.title,
        alias: n.alias,
        training,
        href: base + "?" + query,
        terms: [n.id, n.subtitle, n.explore].join(" "),
      };
    });
  }
  for (const [version, v] of Object.entries(versions)) {
    for (const layer of snapshot.YOLO_SHARED.resolveLayers(v, "n")) {
      index.yolo.push({
        title: layer.module,
        alias: v.name + " · Layer " + layer.id,
        terms: version + " " + layer.stage,
        href: getEntry("yolo")!.href + "?version=" + version + "&view=layers&node=" + layer.id,
      });
    }
  }
  return index;
}
export const nodeIndex = indexNodes();
