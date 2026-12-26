import { nodeIndex } from "../lib/nodeIndex";
import Catalog from "../components/catalog/Catalog";

export default function Home() {
  return <Catalog index={nodeIndex} />;
}
