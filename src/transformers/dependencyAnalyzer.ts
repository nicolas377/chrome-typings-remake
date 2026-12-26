import { type Node, SyntaxKind } from "ts-morph";
import type {
  Ir1,
  Ir1MonofileNamespace,
  Ir1Transformer,
  Ir1TransformerContext,
  NamespaceName,
} from "../ir";
import { debug } from "../utils/debug";

function runDependencyAnalysis(ir: Ir1, context: Ir1TransformerContext): void {
  debug("Starting dependency analyzer");
  for (const namespace of ir.namespaceList) {
    namespace.dependsOn = getDependedOnNamespaces(namespace);
  }
  // TODO
  debug("Done with dependency analyzer");
  return;
}

runDependencyAnalysis satisfies Ir1Transformer;

export default runDependencyAnalysis;

function getDependedOnNamespaces(
  namespace: Ir1MonofileNamespace,
): NamespaceName[] {
  // I think we need to walk through the entire body and see what references pop up
  // Maybe check for symbols that are defined in the monofile?
  // Keep in mind there might be a few errors (e.x. HARFormat stuff), just warn and continue
  namespace.bodyNode.forEachDescendant((node: Node, traversal) => {
    // switch (node.getKind) {}
  });
  return [];
}

// function getOwningNamespace(node: Node): Ir1MonofileNamespace {}
