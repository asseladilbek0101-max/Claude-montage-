// Render selected frames of the Main composition to PNG (bundles once).
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';

const [outDir, ...frames] = process.argv.slice(2);
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'Main', browserExecutable});
for (const f of frames) {
  const output = path.join(outDir, `f${String(f).padStart(5, '0')}.png`);
  await renderStill({serveUrl, composition, frame: Number(f), output, browserExecutable, scale: 0.5});
  console.log('wrote', output);
}
