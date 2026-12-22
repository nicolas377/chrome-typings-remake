import { fileURLToPath } from "url";
import { join as pathJoin } from "node:path";

const __filename = fileURLToPath(import.meta.url);
// Top level of the repo (where README.md is)
export const repoDir = pathJoin(__filename, "..", "..", "..");

export const monoFilePath = pathJoin(repoDir, "test.d.ts");
// export const monoFilePath = pathJoin(repoDir, "old", "index.d.ts");

export const outDirPath = pathJoin(repoDir, "out");
