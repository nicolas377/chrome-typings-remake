// This file is the entrypoint of the program. It will be run with tsx.
import {
  Project as MorphProject,
  type SourceFile as MorphSourceFile,
  type TypeChecker as MorphTypeChecker,
} from "ts-morph";
import { fatal, info, setupLogFile } from "./utils/debug";
import { emitFromIr2 } from "./emitter";
import { parseToIr1 } from "./parser";
import { compileToIr2 } from "./compiler";
import { monoFilePath } from "./utils/constants";

function start(): void {
  setupLogFile();
  const morphProject = new MorphProject();
  const typeChecker: MorphTypeChecker = morphProject.getTypeChecker(); // sitting around in case I need it

  const monoFileSource: MorphSourceFile | undefined =
    morphProject.addSourceFileAtPathIfExists(monoFilePath);
  if (!monoFileSource) {
    fatal(`Could not find monofile at ${monoFilePath}`);
    return;
  }

  info("Setup successful, starting main logic");
  const ir1 = parseToIr1(monoFileSource);
  if (!ir1) {
    fatal("Parse failed, check the logs for more details");
    return;
  }
  // Run transforms on ir1

  const ir2 = compileToIr2(ir1);
  if (!ir2) {
    fatal("Compile failed, check the logs for more details");
    return;
  }
  // Run transforms on ir2

  const emitSuccessful = emitFromIr2(ir2);
  if (!emitSuccessful) {
    fatal("Emit failed, check the logs for more details");
  }
}

try {
  start();
} catch (err) {
  fatal("Uncaught error: " + String(err));
  throw err; // Preserves original stack trace
}
