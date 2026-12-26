import { type Node, type Project } from "ts-morph";
import type {
  Ir1,
  Ir1MonofileNamespace,
  Ir2,
  Ir2Dependency,
  Ir2File,
} from "./ir";
import { info, trace } from "./utils/debug";
import { getNewFilePath } from "./emitter";
import { relative as pathRelative } from "node:path";
import { outDirPath } from "./utils/constants";

export function compileToIr2(ir1: Ir1, project: Project): Ir2 | undefined {
  const fileList: Ir2File[] = [];
  const filesByLightlyQualifiedName: Record<string, Ir2File> = {};

  info("Starting compile");

  for (const ir1Namespace of ir1.namespaceList) {
    const irFileNode = compileIndividualNamespace(ir1Namespace, project);
    if (!irFileNode) {
      // Info since the main function will fatal & exit
      info(`Compilation of ${ir1Namespace.name.fullyQualifiedName} failed`);
      return undefined;
    }

    fileList.push(irFileNode);
    filesByLightlyQualifiedName[irFileNode.name.lightlyQualifiedName] =
      irFileNode;
  }

  return { fileList, filesByLightlyQualifiedName };
}

function compileIndividualNamespace(
  namespace: Ir1MonofileNamespace,
  project: Project,
): Ir2File | undefined {
  const outFileLocation = getNewFilePath(namespace.name);

  // We'll just create it empty for right now
  const newSourceFile = project.createSourceFile(
    outFileLocation,
    namespace.declarationNode.getFullText(),
  );

  const dependencyList = namespace.dependsOn.map<Ir2Dependency>((dep) => ({
    name: dep,
    fulfilled: false,
  }));

  trace(
    `Compiled ${namespace.name.fullyQualifiedName} to go to ${pathRelative(outDirPath, outFileLocation)}`,
  );

  return {
    name: namespace.name,
    sourceFile: newSourceFile,
    dependsOn: dependencyList,
  };
}

// For debug purposes only. Should not be used in the final project!
function printAst(node: Node, indent = 0): void {
  const pad = "  ".repeat(indent);
  const kind = node.getKindName();
  // Trim single-line text previews so large blocks don't clutter output
  const text = node.getText().replace(/\s+/g, " ").slice(0, 40);

  console.log(`${pad}${kind} (${text})`);

  // Use forEachChild for semantic AST nodes, or getChildren() to include tokens/punctuation
  node.forEachChild((child) => {
    printAst(child, indent + 1);
  });
}
