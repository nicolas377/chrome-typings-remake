// This file is the entrypoint of the program. It will be run with tsx.
import {
  Project as MorphProject,
  SourceFile as MorphSourceFile,
  TypeChecker as MorphTypeChecker,
} from "ts-morph";
import { setupLogFile } from "./utils/debug";
import { Ir1 } from "./ir1";
import { Ir2 } from "./ir2";
import { emitFromIr2 } from "./emitter";
import { parseToIr1 } from "./parser";
import { compileToIr2 } from "./compiler";

function start() {
  setupLogFile();
  const morphProject = new MorphProject();
  const typeChecker: MorphTypeChecker = morphProject.getTypeChecker(); // sitting around in case I need it
  const monoFileSource: MorphSourceFile = getMonoFileSourceFile(morphProject);

  const ir1: Ir1 = parseToIr1(monoFileSource);
  // Run transforms on ir1

  const ir2: Ir2 = compileToIr2(ir1);
  // Run transforms on ir2

  emitFromIr2(ir2);
}

function getMonoFileSourceFile(morphProject: MorphProject): MorphSourceFile {
  morphProject.addSourceFileAtPathIfExists();
}

start();
