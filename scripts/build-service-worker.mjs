// Runs after `next build`: lists what was exported, so the browser can keep a
// copy, and stamps it with a version that changes when any file does.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = 'out';
const SKIP = /^(404|_not-found)(\/|\.)|^sw\.js$/;

const files = (await readdir(OUT, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) =>
    path
      .relative(OUT, path.join(entry.parentPath, entry.name))
      .split(path.sep)
      .join('/'),
  )
  .filter((file) => !SKIP.test(file))
  .sort();

const hash = createHash('sha256');
let size = 0;
for (const file of files) {
  const contents = await readFile(path.join(OUT, file));
  hash.update(file).update(contents);
  size += contents.length;
}

// Pages are asked for by folder: learn/ rather than learn/index.html.
const addresses = files.map((file) => file.replace(/(^|\/)index\.html$/, '$1'));

const template = await readFile('scripts/service-worker.js', 'utf8');
await writeFile(
  path.join(OUT, 'sw.js'),
  template
    .replace('{{version}}', hash.digest('hex').slice(0, 12))
    .replace("['{{files}}']", JSON.stringify(addresses)),
);

console.log(
  `Offline copy: ${files.length} files, ${(size / 1024 / 1024).toFixed(1)} MB`,
);
