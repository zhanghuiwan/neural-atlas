import { nodeIndex } from "../../lib/nodeIndex";
import Catalog from "../../components/catalog/Catalog";

export const metadata = { title: "我的收藏" };

export default function Saved() {
  return <Catalog index={nodeIndex} savedOnly />;
}
