import http from 'node:http';import{readFile}from'node:fs/promises';import path from'node:path';import{fileURLToPath}from'node:url';
const root=path.dirname(fileURLToPath(import.meta.url)),port=+(process.argv[2]||8420);
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.bin':'application/octet-stream','.css':'text/css','.webp':'image/webp','.glb':'model/gltf-binary'};
http.createServer(async(q,r)=>{try{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';
const f=path.normalize(path.join(root,p));if(!f.startsWith(root+path.sep))throw 0;const b=await readFile(f);
r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});r.end(b)}catch{r.writeHead(404);r.end('404')}}).on('error',e=>{console.log(e.code==='EADDRINUSE'?'Das Spiel läuft schon: http://localhost:'+port:e.message);process.exit(1)}).listen(port,'127.0.0.1',()=>console.log('Altingen läuft: http://localhost:'+port));
