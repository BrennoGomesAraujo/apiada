import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
// Copy the pinned local npm release into the static output. No CDN.
const entry=fileURLToPath(import.meta.resolve('morphicons/dom'));
let root=dirname(entry);
for(;;){try{if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).name==='morphicons')break}catch{};const parent=dirname(root);if(parent===root)throw Error('Morphicons package not found');root=parent}
const dest=resolve('public/vendor/morphicons');await mkdir(dest,{recursive:true});
await cp(resolve(root,'dist'),resolve(dest,'dist'),{recursive:true});
const rel=relative(root,entry).split(sep).join('/');if(!rel.startsWith('dist/'))throw Error('Unexpected package layout');
await writeFile(resolve(dest,'entry.js'),`export { createMorph } from './${rel}';\n`);
for(const name of ['LICENSE','LICENSE.md','LICENSE.txt'])try{await cp(resolve(root,name),resolve(dest,name));break}catch{}
console.log('Morphicons assets copied.');
