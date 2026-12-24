import {
  createWriteStream,
  existsSync,
  mkdirSync,
  statSync,
  type WriteStream,
} from "node:fs";
import { relative as pathRelative, join as pathJoin } from "node:path";
import { exit as processExit } from "node:process";
import { randomBytes } from "node:crypto";
import { repoDir } from "./constants";

// Logging levels where their corresponding integer values represent the increasing levels of fatality.
const enum LogLevel {
  Trace,
  Debug,
  Info,
  Warn,
  Error,
  Fatal,
}

const logLevelStrings: Record<LogLevel, string> = {
  [LogLevel.Trace]: "TRACE",
  [LogLevel.Debug]: "DEBUG",
  [LogLevel.Info]: "INFO",
  [LogLevel.Warn]: "WARN",
  [LogLevel.Error]: "ERROR",
  [LogLevel.Fatal]: "FATAL",
};

const minLoggingLevel: LogLevel = LogLevel.Trace;
let logFileStream: WriteStream | undefined;

/**
 * Called to set up the logfile. Noop if logfile was already set up.
 * May be called from init, otherwise will be called on the first log.
 * Prints the place of the log file.
 *
 * SIDE EFFECT: sets logFileStream if not set already.
 */
export function setupLogFile(): void {
  if (logFileStream !== undefined) {
    warn("setupLogFile called with already set up logfile");
    return;
  }

  const logDir = pathJoin(repoDir, "logs");

  let logFilePath: string;
  do {
    const hash = randomBytes(3).toString("hex");
    logFilePath = pathJoin(logDir, `${hash}.log`);
  } while (existsSync(logFilePath));

  // createWriteStream won't make the log dir for us
  if (!existsSync(logDir) || !statSync(logDir).isDirectory()) {
    mkdirSync(logDir);
  }

  logFileStream = createWriteStream(logFilePath);

  console.log(`Log file is at ${pathRelative(repoDir, logFilePath)}`);
}

/**
 * Only called when we hit an exception and the process will die immediately.
 * Destructively saves the logfile.
 */
export function destructivelySaveLogFile(): Promise<void> {
  return new Promise((resolve) => {
    if (logFileStream) logFileStream.end(resolve);
    else resolve();
  });
}

function writeToLogFile(msg: string): void {
  if (logFileStream === undefined) {
    setupLogFile();
  }
  if (logFileStream === undefined) {
    // Something terrible happened, how are we still running?
    console.error("Logfile writing hit an unrecoverable exception");
    processExit(1);
  }

  // TODO technically this is bad practice, check to see if the stream hit high water
  logFileStream.write(msg);
}

function logMessage(level: LogLevel, msg: string): void {
  const timestamp = new Date().toISOString();
  const formattedMessage = `[${timestamp}] [${logLevelStrings[level]}]: ${msg}`;

  writeToLogFile(formattedMessage + "\n");
  if (level >= minLoggingLevel) console.log(formattedMessage);
}

export const trace = logMessage.bind(null, LogLevel.Trace);
export const debug = logMessage.bind(null, LogLevel.Debug);
export const info = logMessage.bind(null, LogLevel.Info);
export const warn = logMessage.bind(null, LogLevel.Warn);
export const error = logMessage.bind(null, LogLevel.Error);
export const fatal = logMessage.bind(null, LogLevel.Fatal);
