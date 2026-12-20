import { fileURLToPath } from "url";
import { join as joinPaths } from "node:path";

const __filename = fileURLToPath(import.meta.url);
// Top level of the repo (where README.md is)
export const repoDir = joinPaths(__filename, "..", "..", "..");
