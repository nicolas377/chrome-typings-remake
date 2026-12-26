import type { Ir2, Ir2Transformer, Ir2TransformerContext } from "../ir";
import { debug } from "../utils/debug";

function runDependencyFulfiller(ir: Ir2, context: Ir2TransformerContext): void {
  debug("Starting dependency fulfiller");
  // TODO
  debug("Done with dependency fulfiller");
  return;
}

runDependencyFulfiller satisfies Ir2Transformer;

export default runDependencyFulfiller;
