#!/usr/bin/env node
import { runCli } from '../src/node.js';

runCli(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
