// node tests/screens.cjs 路径/文件.html 临时截图目录
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const out=path.resolve(process.argv[3]||'qa-screens');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true});
 const route=pathToFileURL(path.resolve(process.argv[2])).href;
 const errors=[];
 const views={pc:[1440,960,1],phone:[390,844,1],laptop:[1280,800,1],small:[320,760,1],tablet:[810,980,1],hi:[1440,1180,1.5]};
 for(let [dev,[width,height,dpr]] of Object.entries(views)){
  if(process.argv[4]&&!process.argv[4].split(',').includes(dev))continue;
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr,reducedMotion:'reduce',locale:'zh-CN'});
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>{console.error(e);errors.push(String(e))});
  p.on('console',s=>{if(s.type()==='error')console.error('PAGE',s.text())});
  await p.goto(route);await p.waitForSelector('.heroart img');
  for(const name of (process.argv[5]||'home,voice,desk,studio,pilot,guide,eval').split(',')){
   if(name!=='eval')await p.locator('nav a[href="#'+name+'"]').click();
   else {await p.locator('nav a[href="#voice"]').click();await p.locator('button[data-a="eval"]').click()}
   await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
   const dims=await p.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
   if(dims[1]>dims[0]+1)errors.push(dev+' '+name+' overflow '+dims.join(','));
   if(process.env.NOSHOT!=='1')await p.screenshot({path:path.join(out,dev+'-'+name+'.png'),fullPage:name!=='eval',animations:'disabled'});
   console.log(dev,name,dims.join('x'));
   if(name==='eval')await p.keyboard.press('Escape');
  }
  await p.close();
 }
 await b.close();if(errors.length)throw Error(errors.join('\n'));
})().catch(e=>{console.error(e);process.exit(1)});
