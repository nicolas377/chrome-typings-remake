import { type ModuleDeclaration, type ModuleBlock } from "ts-morph";

export type Ir1 = Ir1MonofileNamespace[];

export interface Ir1MonofileNamespace {
  name: NamespaceName;
  declarationNode: ModuleDeclaration;
  bodyNode: ModuleBlock;
  leadingCommentLines: string[];
  trailingCommentLines: string[];
}

export interface NamespaceName {
  /** chrome.x.y */
  fullyQualifiedName: string;
  /** x.y */
  lightlyQualifiedName: string;
  /** ["x", "y"] */
  namespaceParts: string[];
}
