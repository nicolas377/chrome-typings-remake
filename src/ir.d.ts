import type {
  ModuleDeclaration,
  ModuleBlock,
  TypeChecker,
  SourceFile,
} from "ts-morph";

export interface NamespaceName {
  /** chrome.x.y */
  fullyQualifiedName: string;
  /** x.y */
  lightlyQualifiedName: string;
  /** ["x", "y"] */
  namespaceParts: string[];
}

// ***IR1***

export type Ir1 = Ir1MonofileNamespace[];

export interface Ir1MonofileNamespace {
  name: NamespaceName;
  declarationNode: ModuleDeclaration;
  bodyNode: ModuleBlock;
  leadingCommentLines: string[];
  trailingCommentLines: string[];
  // TODO: Empty at first but will be filled in a transform
  dependsOn: NamespaceName[];
}

// Transforms
export type Ir1Transformer = (ir: Ir1, context: Ir1TransformerContext) => void;

export interface Ir1TransformerContext {
  typeChecker: TypeChecker;
}

// ***IR2***

export interface Ir2 {
  fileList: Ir2File[];
}

export interface Ir2File {
  name: NamespaceName;
  sourceFile: SourceFile;
  dependsOn: Ir2Dependency[];
}

// TODO fill this out more when thinking about deps
export interface Ir2Dependency {
  name: NamespaceName;
  fulfilled: boolean;
}

// Transformer types
export type Ir2Transformer = (ir: Ir2, context: Ir2TransformerContext) => void;

export interface Ir2TransformerContext {
  typeChecker: TypeChecker;
}
