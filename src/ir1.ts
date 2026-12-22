export interface NamespaceName {
  /** chrome.x.y */
  fullyQualifiedName: string;
  /** x.y */
  lightlyQualifiedName: string;
  /** ["x", "y"] */
  namespaceParts: string[];
}

export interface Ir1MonofileNamespace {
  name: NamespaceName;
}

export type Ir1 = Ir1MonofileNamespace[];
