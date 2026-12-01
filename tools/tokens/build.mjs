import { writeFileSync } from 'node:fs';
import { OUTPUT, generate, load } from './tokens.mjs';

writeFileSync(OUTPUT, generate(load()));
console.log(`Tokens written to ${OUTPUT}`);
