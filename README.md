# Unicode Path Search

A dependency-free match helper for file search tools. Match canonically equivalent Unicode spellings with NFC while returning the *original* enumerated path, not a normalized pathname. On filesystems that distinguish composed and decomposed names, rewriting the result can open the wrong file or fail to open it.

```js
import { searchPaths } from './unicode-path-search.mjs';
const hits = searchPaths(['cafe\u0301.txt'], 'caf\u00e9');
// hits[0] retains the decomposed spelling from enumeration
```

The helper performs case-sensitive substring search; no compatibility folding, filesystem walking, deduplication, ranking, or rewriting. Preserve every original path identity even if several entries share the same normalized search key. The input ordering is preserved. Supply paths obtained by your own enumerator; this helper does not determine whether a path can be safely opened.

CLI: provide a JSON array of path strings on stdin and a query argument:

```sh
node unicode-path-search.mjs 'café' < paths.json
```

PowerShell: `Get-Content paths.json -Raw | node unicode-path-search.mjs 'café'`. Output is the JSON array of matching original strings. Invalid input exits 2. Output contains paths, so use synthetic fixtures if you plan to share it.

Node 20+; `node --test` runs pure tests and actual filesystem fixtures with Hangul decomposition and two canonically equivalent distinct filenames. The dual-file test skips on filesystems that alias equivalent names. No upstream code or private paths are included.
