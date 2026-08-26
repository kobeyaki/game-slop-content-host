import {createServer} from 'node:http';
import {createReadStream,existsSync,realpathSync,statSync} from 'node:fs';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const root=realpathSync(resolve(here,'dist'));
const host='127.0.0.1';
const parsedPort=Number.parseInt(process.env.PORT||'4181',10);
if(!Number.isInteger(parsedPort)||parsedPort<1||parsedPort>65535)throw new Error('PORT must be an integer from 1 to 65535.');
const platformOrigin=new URL(process.env.PLATFORM_ORIGIN||'http://127.0.0.1:4180').origin;

const types=new Map([
  ['.html','text/html; charset=utf-8'],
  ['.js','text/javascript; charset=utf-8'],
  ['.json','application/json; charset=utf-8'],
  ['.css','text/css; charset=utf-8'],
  ['.png','image/png'],
  ['.webp','image/webp'],
  ['.woff2','font/woff2'],
  ['.ttf','font/ttf'],
  ['.mp3','audio/mpeg'],
  ['.wav','audio/wav'],
]);

function safeFilePath(rawUrl){
  let pathname;
  try{pathname=decodeURIComponent(new URL(rawUrl,`http://${host}:${parsedPort}`).pathname)}catch{return null}
  if(pathname.includes('\0')||pathname.includes('\\'))return null;
  const candidate=resolve(root,`.${pathname}`);
  if(candidate!==root&&!candidate.startsWith(`${root}${sep}`))return null;
  return candidate;
}

createServer((request,response)=>{
  const file=safeFilePath(request.url||'/');
  if(!file||!existsSync(file)||!statSync(file).isFile()){
    response.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});
    response.end('Not found');
    return;
  }

  response.writeHead(200,{
    'Content-Type':types.get(extname(file).toLowerCase())||'application/octet-stream',
    'Cache-Control':'no-store',
    'Content-Security-Policy':`default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' ${platformOrigin}; frame-ancestors ${platformOrigin}; base-uri 'none'; form-action 'none'; object-src 'none'`,
    'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'cross-origin',
  });
  if(request.method==='HEAD'){response.end();return}
  createReadStream(file).pipe(response);
}).listen(parsedPort,host,()=>{
  process.stdout.write(`Game content: http://${host}:${parsedPort}\nPlatform allowed: ${platformOrigin}\n`);
});
