import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
// Optional only. Install and review a pinned Morphicons release before running.
const entry=fileURLToPath(import.meta.resolve('morphicons/dom'));
let root=dirname(entry);
for(;;){try{if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).name==='morphicons')break}catch{};const parent=dirname(root);if(parent===root)throw Error('Morphicons package not found');root=parent}
const dest=resolve('public/vendor/morphicons');await mkdir(dest,{recursive:true});
await cp(resolve(root,'dist'),resolve(dest,'dist'),{recursive:true});
const rel=relative(root,entry).split(sep).join('/');if(!rel.startsWith('dist/'))throw Error('Unexpected package layout');
await writeFile(resolve(dest,'entry.js'),`export { createMorph } from './${rel}';\n`);
for(const name of ['LICENSE','LICENSE.md','LICENSE.txt'])try{await cp(resolve(root,name),resolve(dest,name));break}catch{}
const file=resolve('public/index.html');let html=await readFile(file,'utf8');html=html.replace('data-fade-transition>','data-fade-transition data-morphicons>');await writeFile(file,html);
console.log('Optional Morphicons assets copied. Verify animation before deploying.');
