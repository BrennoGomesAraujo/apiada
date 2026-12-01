import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);}
const files=['server.mjs',...['api','lib','public','scripts','tests'].flatMap(walk)].filter(x=>/\.(?:m?js)$/.test(x));
for(const file of files){const p=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});if(p.status!==0)process.exit(1);}
const version=JSON.parse(readFileSync('package.json','utf8')).version;
if(JSON.parse(readFileSync('public/openapi.yaml','utf8')).info.version!==version)throw Error('OpenAPI version mismatch');
console.log(`${files.length} arquivos JavaScript verificados; versão ${version}.`);
