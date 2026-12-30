import {chromium} from 'playwright';
import {readFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {PNG} from 'pngjs';
export const root=process.cwd();
export const manifest=JSON.parse(readFileSync('frozen-reference/manifest.json'));
export const mapping=JSON.parse(readFileSync('localization-map.json')).resources;
export const routes=mapping.filter(r=>r.category==='route-html').map(r=>r.url);
const originals=new Map(manifest.resources.map(r=>[r.requested_url,r]));
export async function launch(){process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(root,'.cache/ms-playwright');return chromium.launch({executablePath:path.join(root,'.cache/ms-playwright',readdirSync(path.join(root,'.cache/ms-playwright')).find(n=>n.startsWith('chromium_headless_shell-')),'chrome-headless-shell-linux64/chrome-headless-shell'),headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],env:{...process.env,LD_LIBRARY_PATH:path.join(root,'.cache/browser-libs/usr/lib/x86_64-linux-gnu')}})}
export async function surface(browser,kind,width,height=900){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'en-GB',timezoneId:'UTC',colorScheme:'light',serviceWorkers:'block',reducedMotion:'reduce'});
 const origin=kind==='original'?'https://morrowoptometry.framer.website':'https://local.test';
 const blocked=[],errors=[];
 await context.addInitScript(()=>{navigator.sendBeacon=()=>false;document.addEventListener('submit',e=>e.preventDefault(),true);Date.now=()=>1798588800000;});
 await context.route('**/*',async route=>{
  const request=route.request(),u=new URL(request.url());
  if(!['GET','HEAD'].includes(request.method())||['media','websocket'].includes(request.resourceType())){blocked.push(request.url());return route.abort()}
  let row,file,status=200,mime;
  if(kind==='original'){
   if(u.hostname==='events.framer.com'||u.href==='https://framer.com/edit/init.mjs'){blocked.push(u.href);return route.fulfill({contentType:'text/javascript',body:u.hostname==='events.framer.com'?'/* analytics excluded */':'export function createEditorBar(){return ()=>null}'});}
   row=originals.get(u.href);
   if(!row&&u.searchParams.has('range')){const v=new URL(u);v.searchParams.delete('range');row=originals.get(v.href)}
   if(!row&&u.origin===origin){row=originals.get(origin+u.pathname)}
   if(row){file=path.join(root,row.local_path);status=row.http_status;mime=row.content_type}
  }else if(u.origin===origin){
   const item=mapping.find(r=>r.url===u.pathname);
   file=item?path.join(root,item.output.replace(/^site\//,'site-kountry/')):path.join(root,'site-kountry',u.pathname);
   if(!existsSync(file)){file=path.join(root,'site-kountry/404/index.html');status=404}
   if(item?.url==='/404')status=404;
   mime=item?manifest.resources.find(r=>r.requested_url===item.source_url)?.content_type:undefined;
  }
  if(!file){blocked.push(u.href);return route.abort()}
  let body=readFileSync(file);
  if(kind==='original'&&u.searchParams.has('range'))body=Buffer.concat(u.searchParams.get('range').split(',').map(r=>{const [a,b]=r.split('-').map(Number);return body.subarray(a,b+1)}));
  mime ||=file.endsWith('.mjs')||file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream';
  return route.fulfill({status,contentType:mime,headers:{'access-control-allow-origin':'*'},body:request.method()==='HEAD'?Buffer.alloc(0):body});
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 return {context,page,origin,blocked,errors};
}
export async function settle(page){await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode().catch(()=>{})))});await page.waitForTimeout(1200);await page.evaluate(()=>{for(const a of document.getAnimations()){try{a.finish()}catch{a.pause()}}})}
export async function metrics(page){return page.evaluate(()=>({title:document.title,heading:document.querySelector('h1')?.textContent,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,fonts:document.fonts.status,images:[...document.images].filter(i=>{let r=i.getBoundingClientRect();return r.width&&r.height&&r.top<innerHeight}).map(i=>({loaded:i.complete&&i.naturalWidth>0,width:i.clientWidth,height:i.clientHeight})),header:document.querySelector('header')?.getBoundingClientRect().toJSON(),footer:document.querySelector('footer')?.getBoundingClientRect().toJSON()}))}
export function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);if(x.width!==y.width||x.height!==y.height)return{dimensionMismatch:true};let different=0,max=0;for(let i=0;i<x.data.length;i+=4){let d=Math.max(...[0,1,2].map(j=>Math.abs(x.data[i+j]-y.data[i+j])));if(d>8)different++;max=Math.max(max,d)}return{pixels:x.width*x.height,differentPixels:different,differentRatio:different/(x.width*x.height),maxChannelDifference:max}}
