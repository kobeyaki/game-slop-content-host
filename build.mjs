import {cpSync,mkdirSync,rmSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const output=resolve(here,'dist');
rmSync(output,{recursive:true,force:true});
mkdirSync(output,{recursive:true});
cpSync(resolve(here,'..','public','games'),resolve(output,'games'),{recursive:true});
