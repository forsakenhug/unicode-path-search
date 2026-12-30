import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { searchPaths } from './unicode-path-search.mjs';

const nfc = 'caf\u00e9.txt';
const nfd = 'cafe\u0301.txt';
const jamo = '\u1100\u1161.txt';
const syllable = '\uac00.txt';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixture-'));
  const files = [];
  t.after(() => {
    for (const file of files) fs.unlinkSync(file);
    fs.rmdirSync(root);
  });
  return { root, add(name, text) {
    const file = path.join(root, name);
    fs.writeFileSync(file, text, { flag: 'wx' });
    files.push(file);
  }};
}

test('matches composed query against decomposed path without rewriting it', () => {
  assert.deepEqual(searchPaths([nfd, 'other.txt'], nfc), [nfd]);
});
test('matches decomposed query against composed path', () => assert.deepEqual(searchPaths([nfc], nfd), [nfc]));
test('matches Hangul jamo against whole syllable', () => assert.deepEqual(searchPaths([jamo], syllable), [jamo]));
test('keeps distinct canonical-equivalent path identities and input order', () => assert.deepEqual(searchPaths([nfd, nfc], nfc), [nfd, nfc]));
test('does not compatibility-fold full width text', () => assert.deepEqual(searchPaths(['\uff21.txt'], 'A'), []));
test('case remains explicit and unchanged', () => assert.deepEqual(searchPaths(['ABC.txt'], 'abc'), []));
test('normalized matching includes fragments', () => assert.deepEqual(searchPaths(['folder/' + nfd], 'caf\u00e9'), ['folder/' + nfd]));
test('invalid paths rejected', () => assert.throws(() => searchPaths([123], 'a'), TypeError));
test('empty query returns all paths unchanged', () => assert.deepEqual(searchPaths([nfd,nfc], ''), [nfd,nfc]));
test('real filesystem: match both query forms and reopen the original decomposed entry', t => {
  const f=fixture(t); f.add(jamo,'jamo data');
  const onDisk=fs.readdirSync(f.root);
  assert.equal(onDisk.length,1);
  for(const query of [jamo,syllable]) {
    const matches=searchPaths(onDisk,query);
    assert.deepEqual(matches,onDisk);
    assert.equal(fs.readFileSync(path.join(f.root,matches[0]),'utf8'),'jamo data');
  }
  if(onDisk[0]!==syllable && !fs.existsSync(path.join(f.root,syllable))) {
    assert.throws(() => fs.readFileSync(path.join(f.root,onDisk[0].normalize('NFC'))), {code:'ENOENT'});
  } else t.diagnostic('filesystem aliases or rewrites canonical spellings; portability check only');
});
test('real filesystem: return both distinct filenames where supported', t => {
  const f=fixture(t); f.add(nfd,'decomposed');
  try { f.add(nfc,'composed'); } catch(error) {
    if(error.code==='EEXIST') return t.skip('filesystem aliases canonical spellings');
    throw error;
  }
  const onDisk=fs.readdirSync(f.root);
  const matches=searchPaths(onDisk,nfc);
  assert.equal(matches.length,2);
  assert.deepEqual(new Set(matches.map(name => fs.readFileSync(path.join(f.root,name),'utf8'))),new Set(['decomposed','composed']));
});
test('CLI writes unchanged path identity to JSON', () => {
  const program=fileURLToPath(new URL('./unicode-path-search.mjs',import.meta.url));
  const result=spawnSync(process.execPath,[program,nfc],{input:JSON.stringify([nfd]),encoding:'utf8'});
  assert.equal(result.status,0);
  assert.deepEqual(JSON.parse(result.stdout),[nfd]);
});
