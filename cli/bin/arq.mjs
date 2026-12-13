#!/usr/bin/env node
import { executarCli } from '../lib/cli.mjs';

const codigo = await executarCli(process.argv.slice(2));
process.exitCode = codigo;
