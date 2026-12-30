import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function searchPaths(paths, query) {
  if (!Array.isArray(paths) || paths.some(p => typeof p !== 'string')) {
    throw new TypeError('paths must be an array of strings');
  }
  if (typeof query !== 'string') throw new TypeError('query must be a string');
  const needle = query.normalize('NFC');
  return paths.filter(path => path.normalize('NFC').includes(needle));
}

export function main(args, input) {
  if (args.length !== 1) throw new TypeError('usage: node unicode-path-search.mjs <query> < paths.json');
  return JSON.stringify(searchPaths(JSON.parse(input), args[0]), null, 2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.stdout.write(main(process.argv.slice(2), readFileSync(0, 'utf8')) + '\n');
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 2;
  }
}
