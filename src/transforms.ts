import type {
  Ir1,
  Ir1Transformer,
  Ir1TransformerContext,
  Ir2,
  Ir2Transformer,
} from "./ir";
import dependencyAnalyzer from "./transformers/dependencyAnalyzer";
import dependencyFulfiller from "./transformers/dependencyFulfiller";
import referenceNormalizer from "./transformers/referenceNormalizer";
import { info } from "./utils/debug";

// Will be run in order in the array
const ir1Transforms: Ir1Transformer[] = [
  dependencyAnalyzer,
  referenceNormalizer,
];
const ir2Transforms: Ir2Transformer[] = [dependencyFulfiller]; // TODO debugger namespace special handling?

// Transforms will side effect the IR, so we're taking advantage of the fact that JS
// passes non-primitive types by reference (it's technically more complicated but it
// passes the pointer so I'm calling it PBR)

export function runIr1Transforms(
  ir: Ir1,
  context: Ir1TransformerContext,
): void {
  info("Starting IR1 transforms");
  for (const transform of ir1Transforms) {
    transform(ir, context);
  }
  info("Done with IR1 transforms");
}

export function runIr2Transforms(
  ir: Ir2,
  context: Ir1TransformerContext,
): void {
  info("Starting IR2 transforms");
  for (const transform of ir2Transforms) {
    transform(ir, context);
  }
  info("Done with IR2 transforms");
}
