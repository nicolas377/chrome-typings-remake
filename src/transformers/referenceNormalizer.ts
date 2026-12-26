import type { Ir1, Ir1Transformer, Ir1TransformerContext } from "../ir";
import { debug } from "../utils/debug";

function runReferenceNormalizer(ir: Ir1, context: Ir1TransformerContext): void {
  debug("Starting reference normalizer");
  // TODO
  debug("Done with reference normalizer");
  return;
}

runReferenceNormalizer satisfies Ir1Transformer;

export default runReferenceNormalizer;
