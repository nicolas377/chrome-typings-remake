// This file is the entrypoint of the program. It will be run with tsx.
import { Project, type SourceFile, type TypeChecker } from "ts-morph";
import {
  debug,
  destructivelySaveLogFile,
  fatal,
  info,
  setupLogFile,
} from "./utils/debug";
import { emitFromIr2 } from "./emitter";
import { parseToIr1 } from "./parser";
import { compileToIr2 } from "./compiler";
import { monoFilePath, outDirPath } from "./utils/constants";
import { runIr1Transforms, runIr2Transforms } from "./transforms";
import { mkdirSync, rmSync } from "node:fs";

function start(): void {
  setupLogFile();
  const project = new Project();
  const typeChecker: TypeChecker = project.getTypeChecker();

  // Remove (and create again) the out directory
  rmSync(outDirPath, { recursive: true, force: true });
  mkdirSync(outDirPath);
  debug("Recreated out directory");

  const monoFileSource: SourceFile | undefined =
    project.addSourceFileAtPathIfExists(monoFilePath);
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

  runIr1Transforms(ir1, { typeChecker });

  const ir2 = compileToIr2(ir1, { project, typeChecker });
  if (!ir2) {
    fatal("Compile failed, check the logs for more details");
    return;
  }

  runIr2Transforms(ir2, { typeChecker });

  const emitSuccessful = emitFromIr2(ir2);
  if (!emitSuccessful) {
    fatal("Emit failed, check the logs for more details");
    return;
  }

  console.log("Done.");
}

try {
  start();
} catch (err) {
  fatal("Uncaught error: " + String(err));
  await destructivelySaveLogFile();
  throw err; // Should preserve original stack trace
}
