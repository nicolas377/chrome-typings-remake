import {
  type SourceFile as MorphSourceFile,
  Node,
  type ModuleDeclaration,
  type ModuleBlock,
} from "ts-morph";
import type { Ir1, Ir1MonofileNamespace, NamespaceName } from "./ir1";
import { debug, error, info, warn } from "./utils/debug";

export function parseToIr1(
  monofileSourceFile: MorphSourceFile,
): Ir1 | undefined {
  debug("Starting parse");

  const chromeNamespaceBodyNode = findChromeNamespaceBody(monofileSourceFile);
  if (!chromeNamespaceBodyNode) return;

  // The namespaces we're looking for (e.x. tabs) are children of this node
  info("Found the chrome namespace, starting loop through child nodes");
  const irList: Ir1 = [];

  chromeNamespaceBodyNode.forEachChild((node) => {
    if (!Node.isModuleDeclaration(node)) return;

    const namespaceNode: Ir1MonofileNamespace | undefined =
      buildIrNamespaceNodeFromSource(node);
    if (namespaceNode) {
      debug(
        `Created IR namespace node for ${namespaceNode.name.fullyQualifiedName}`,
      );
      irList.push(namespaceNode);
    }
  });

  info(
    `Done looping through child nodes, made ${irList.length} namespaces in IR1`,
  );

  return irList;
}

function buildIrNamespaceNodeFromSource(
  sourceNode: ModuleDeclaration,
): Ir1MonofileNamespace | undefined {
  // .getName on the ModuleDeclaration should give the lightly qualified name
  // console.log(`Found module ${sourceNode.getName()}, tree:`);
  // printAst(sourceNode);

  const nameStruct: NamespaceName =
    buildNamespaceNameStructFromLightlyQualifiedName(sourceNode.getName());

  const bodyNode: ModuleBlock | undefined = findNamespaceBlock(
    sourceNode,
    nameStruct,
  );
  if (!bodyNode) {
    warn(`Couldn't find body for ${nameStruct.fullyQualifiedName}, skipping`);
    return undefined;
  }

  return {
    name: nameStruct,
    bodyNode: bodyNode,
    declarationNode: sourceNode,
    leadingCommentLines: sourceNode
      .getLeadingCommentRanges()
      .map((range) => range.getText()),
    trailingCommentLines: sourceNode
      .getTrailingCommentRanges()
      .map((range) => range.getText()),
  };
}

/**
 * Given the namespace ModuleDeclaration node that matches the given name, finds the corresponding body ModuleBlock.
 *
 * For non-trivial namespace declarations (e.x. export namespace x.y), the compiler uses a ModuleDeclaration for
 * the namespace x and nests a ModuleDeclaration for the namespace x.y inside it. The nested ModuleDeclaration
 * is the one that contains the ModuleBlock.
 *
 * This function will look through the declaration nodes to find the block node. It also sanity checks against
 * the generated name information.
 *
 * @returns undefined if a block node couldn't be found
 */
function findNamespaceBlock(
  namespaceDeclNode: ModuleDeclaration,
  name: NamespaceName,
): ModuleBlock | undefined {
  const numNameParts = name.namespaceParts.length;

  let currentDeclNode = namespaceDeclNode;

  // Iteratively move down the chain of ModuleDeclarations until we find the last declaration before the body
  // TODO surely there's a better way to write this
  for (let i = 1; i < numNameParts; i++) {
    const nextModuleNamePart = name.namespaceParts[i];
    if (nextModuleNamePart === undefined) {
      error("OOB access in findNamespaceBlock");
      info(
        `Attempted to access index ${i} on array ${JSON.stringify(name.namespaceParts)}`,
      );
      return undefined;
    }

    const nextModule = currentDeclNode.getBody();
    if (Node.isModuleDeclaration(nextModule)) {
      currentDeclNode = nextModule;
    } else {
      error(
        `Failed to find nested module declaration for ${nextModuleNamePart} inside nest structure`,
      );
      return undefined;
    }
  }

  // We've now iterated ourselved to the last namespace, the module block should be here
  const bodyNode = currentDeclNode.getBody();
  if (Node.isModuleBlock(bodyNode)) {
    return bodyNode;
  } else {
    info(
      "Expected to find a ModuleBlock here in a trivial namespace at the top but didn't",
    );
    return undefined;
  }
}

/**
 * Attempts to find the body of the "declare namespace chrome" definition currently at line 27 of the old types.
 * This is where all the juicy subnamespaces we want to get to live.
 *
 * @returns undefined if we can't find it so we can exit early
 */
function findChromeNamespaceBody(
  monofileSourceFile: MorphSourceFile,
): ModuleBlock | undefined {
  // Since there's only one namespace chrome def in this file, we can just query for the ModuleDeclaration.
  const topChromeNamespace: ModuleDeclaration | undefined =
    monofileSourceFile.getModule("chrome");
  if (!topChromeNamespace) {
    error("Couldn't find the declaration of the chrome namespace");
    return undefined;
  }

  // Top level must have a body
  // The other namespaces are children ModuleDeclarations of the top level's ModuleBlock
  const bodyNode = topChromeNamespace.getBody();
  if (!Node.isModuleBlock(bodyNode)) {
    error("The top chrome namespace did not have a ModuleBlock where expected");
    return undefined;
  }

  return bodyNode;
}

function buildNamespaceNameStructFromLightlyQualifiedName(
  lightlyQualifiedName: string,
): NamespaceName {
  return {
    fullyQualifiedName: `chrome.${lightlyQualifiedName}`,
    lightlyQualifiedName,
    namespaceParts: lightlyQualifiedName.split("."),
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
