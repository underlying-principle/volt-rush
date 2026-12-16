const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
http.createServer((req,res)=>{
 const name=decodeURIComponent(req.url.split('?')[0]);
 const p=path.resolve(root,'.'+(name.endsWith('/')?name+'index.html':name));
 if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);return res.end('Not found');}res.setHeader('Content-Type',p.endsWith('.html')?'text/html':'text/plain');res.end(b);});
}).listen(0,'127.0.0.1',function(){console.log('http://127.0.0.1:'+this.address().port);});
