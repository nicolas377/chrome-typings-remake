// This file is the entrypoint of the program. It will be run with tsx.
import { setupLogFile } from "./utils/debug";

function start() {
  setupLogFile();
}

start();
