import { join as pathJoin } from "node:path";
import type { Ir2, Ir2File, NamespaceName } from "./ir";
import { outDirPath } from "./utils/constants";
import { error, info, warn } from "./utils/debug";

/** @return A success boolean */
export function emitFromIr2(ir2: Ir2): boolean {
  info("Starting emit");

  const allEmitsSucceeded: boolean = ir2.fileList
    .map((file) => emitFile(file))
    .every((success) => success);

  info("Done with emit");
  return allEmitsSucceeded;
}

/**
 * Helper for the compiler to know where we'd like to put a certain namespace.
 * E.x. chrome.devtools.network should go at newDir/devtools/network.d.ts,
 * chrome.tabs goes in newDir/tabs.d.ts
 *
 * Also handles these edge cases:
 * - chrome.debugger is declared as _debugger, we'll put it in debugger.d.ts
 * and deal with the keyword issue in the compiler
 *
 * @returns The full path of where we'd like the passed namespace to go.
 */
export function getNewFilePath(namespaceName: NamespaceName): string {
  let relativePath = "";

  for (let [i, part] of namespaceName.namespaceParts.entries()) {
    if (i === namespaceName.namespaceParts.length - 1) {
      // Last entry, resolve the file name
      if (part === "_debugger") part = "debugger";

      relativePath += part + ".d.ts";
    } else {
      relativePath += part + "/";
    }
  }

  return pathJoin(outDirPath, relativePath);
}

function emitFile(file: Ir2File): boolean {
  if (file.dependsOn.some((dep) => !dep.fulfilled)) {
    warn(`Found unfulfilled deps in ${file.name.fullyQualifiedName}`);
  }

  // TODO bring in dprint or prettier?
  try {
    file.sourceFile.formatText();
    file.sourceFile.saveSync();
  } catch (err) {
    error(`Error saving ${file.name.fullyQualifiedName}` + String(err));
    return false;
  }

  return true;
}
