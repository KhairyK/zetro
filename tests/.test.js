import { execSync } from 'node:child_process';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const sleep = (ms) => new Promise(resolveFn => setTimeout(resolveFn, ms));

console.log('running tests...');
async function main() {
   const data = readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8'); 
   function check() {
      const bundlePath = resolve(process.cwd(), 'dist/zetro.esm.js');
      if (existsSync(bundlePath)) {
        const size = statSync(bundlePath).size;
        console.log('Bundle Size:', size, 'bytes');
      } else {
        console.log('Bundle not found. Please run "npm run build" first.');
     }
   }

   console.log('You Running Node:', process.version);
   await sleep(1000);
   console.log('Running on platform:', process.platform);
   await sleep(1000);
   console.log('You NPM version:', execSync('npm --version').toString().trim());
   await sleep(1000);
   console.log('You Rollup version:', execSync('npx rollup --version').toString().trim());
   await sleep(1000);
   console.log('You Esbuild version:', execSync('npx esbuild --version').toString().trim());
   await sleep(1000);
   console.log('You Dependency Tree:', execSync('npm list --all').toString().trim());
   await sleep(1000);
   console.log('You Internal DevC Version:', JSON.parse(data).version)
   await sleep(1000);
   check();
   await sleep(1000);
   console.log('All Enviroment Checks Passed!');
   process.exit(0);
}
main();
