// node render.cjs <outdir> t1,t2,...   or   node render.cjs <outdir> all <worker> <workers>
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),mt={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(f)]||'text/plain'});r.end(d)})}).listen(0,'127.0.0.1');
await new Promise(r=>s.once('listening',r));const [out,a,w,n]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('console',m=>m.type()=='error'&&console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/index.html`);await p.waitForFunction('window.ready',null,{timeout:120000});
const T=a==='all'?Array.from({length:300},(_,i)=>i).filter(i=>i%n==w).map(i=>[i,i/30]):a.split(',').map(x=>[x,+x]);const t0=Date.now();
for(const [i,t] of T){const f=path.join(out,(a==='all'?String(i).padStart(4,'0'):'t'+i)+'.jpg');await p.evaluate(t=>renderAt(t),t);await p.screenshot({path:f,type:'jpeg',quality:96})}
console.log(T.length,'frames',(Date.now()-t0)/1000,'s');await b.close();s.close()})();
