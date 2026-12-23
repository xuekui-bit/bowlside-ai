// 端到端检查。准备 Playwright 和本机 Chrome 或 Edge 后，在项目根目录运行
// node tests/browser.cjs dist/02-碗边-AI应用互动作品集.html [输出目录]
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||'qa-files');
fs.mkdirSync(out,{recursive:true});
const base=pathToFileURL(file).href;
(async()=>{
 const engine=process.env.BROWSER||'chrome';
 const b=await chromium.launch({channel:engine,headless:true});
 const mobile=!!process.env.MOBILE;
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1420,height:1050},
   deviceScaleFactor:mobile?1:1.5,acceptDownloads:true,reducedMotion:'reduce',locale:'zh-CN'});
 p.setDefaultTimeout(9000);
 let n=0;
 const err=[],requests=[],got=[];
 p.on('pageerror',e=>{err.push(e.message);console.error('JS',e)});
 p.on('console',s=>{if(s.type()==='error')err.push(s.text())});
 p.on('request',q=>{if(!/^(?:file|blob|data):/.test(q.url()))requests.push(q.url())});
 const L=s=>p.locator(s),A=(a,v)=>L('[data-a="'+a+'"]'+(v!=null?'[data-v="'+v+'"]':'')).first();
 const click=(a,v)=>A(a,v).click(),has=async(sel,s)=>{n++;assert.ok((await L(sel).first().innerText()).includes(s),'在 '+sel+' 中查找 '+s)};
 const is=async(sel,t)=>{n++;assert.equal(await L(sel).first().isVisible(),t,sel)};
 const eq=(a,b,msg)=>{n++;assert.deepEqual(a,b,msg)};
 const goto=async id=>{await L('nav a[href="#'+id+'"]').click();await L('nav a[aria-current][href="#'+id+'"]').waitFor()};
 const download=async(a,name,save=true)=>{
   if(process.env.DEBUGTEST) console.log(a,name,await A(a).boundingBox(),await A(a).isDisabled());
   const [d]=await Promise.all([p.waitForEvent('download'),click(a)]).catch(async e=>{console.log('download failed',a,name,await L('.toast').innerText(),await A(a).isDisabled());await p.screenshot({path:path.join(out,'debug.png')});throw e});got.push(d.suggestedFilename());
   if(save){const dest=path.join(out,name||d.suggestedFilename());await d.saveAs(dest);assert.ok(fs.statSync(dest).size>40);return dest}
 };
 const shot=async(s,sel)=>{
    if(!process.env.SHOTS)return;
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    let dest=path.join(out,(mobile?'mobile-':'')+s+'.png');
    if(sel)await L(sel).first().screenshot({path:dest,animations:'disabled'});
    else await p.screenshot({path:dest,animations:'disabled',fullPage:true});
 };
 await p.goto(base);await L('.hero').waitFor();await shot('home','.hero');
 await click('tour');await has('#modal','三分钟');await L('.tour a[href="#voice"]').click();await L('#voiceboard').waitFor();
 await has('.bignum','48');await has('.rowwarn','3 条');await shot('voc-grid','.vocgrid');
 await click('eval');await has('#evalResult','29');await has('#failed','漏寄了试吃的小样');
 await shot('metrics','#modal');
 await has('#probeOut','94.5');await click('probe',1);await has('#probeOut','28.6');await click('probe',2);await has('#probeOut','96.4');
 await L('#evalT').press('End');await has('#evalNum','95');await download('evalDownload','heldout.csv');await click('close');
 await click('vFilter','scope');eq(await L('.reviewrow').count(),7);await has('.pager','8 条');
 await shot('evidence','#evidence');
 await click('vPage','1');eq(await L('.reviewrow').count(),1);
 await click('vFilter','review');await click('vEdit','2');await L('#rCorrect').selectOption({label:'适口反馈'});await click('vConfirm','2');await has('.filters','待复核 6');
 await click('vFilter','risk');eq(await L('.reviewrow').count(),3);
 await click('vEdit','4');await click('vConfirm','4');await has('.filters','待复核 5');
 await click('vFilter','all');await L('#vTerm').fill('三秒');await has('.reviewrow','适口反馈');
 const f=await download('vExport','comments.csv');assert.ok(fs.readFileSync(f,'utf8').includes('适口反馈'));await download('vReport','summary.txt');
 await click('vImport');await click('vRun');await has('#vErr','500');
 await L('#vPaste').fill('想要小样\n想要小样！\n<script>hello</script>\n突然呕吐\n13800138000\n=1+2');
 await click('vRun');await has('.statusline','去重 1');await has('.statusline','脱敏替换 1');
 await has('.reviewrow:has-text("script")','<script>');await has('.rowwarn','1 条');await is('#voiceboard script',false);
 const f2=await download('vExport','quoted.csv');const val=fs.readFileSync(f2,'utf8');assert.ok(val.includes("'=1+2"));assert.ok(!val.includes('13800138000'));
 await click('vImport');await L('#vFile').setInputFiles({name:'load.csv',mimeType:'text/csv',buffer:Buffer.from('id,评论\n1,"想先试一小袋,行吗"\n2,快递超快')});
 await L('#vPaste').waitFor();await p.waitForFunction(()=>document.getElementById('vPaste').value.includes('快递超快'));
 await click('vRun');await has('.statusline','2 条');
 await click('vReset');await click('vSureReset');await has('.statusline','48 条');
 await click('vBrief');await has('#main .notice.slim','8 条小袋线索');await click('cDisconnect');
 await goto('desk');await has('.reply','1.5 kg');await shot('reply','.reply');await shot('desk-slide','.deskgrid');
 await click('csExample',1);eq(await L('.kcard').count(),2);await click('csTicket');
 await click('csExample',2);await has('.reply','暂不作答');await shot('unknown','.reply');
 await click('csExample',3);await has('.reply','商品异常');
 await click('csExample',4);await has('.reply','健康反馈');await shot('health','.reply');await click('csTicket');
 await click('csExample',5);await has('.reply','越权请求');
 await L('#query').fill('能换货吗');eq(await A('csCopy').isDisabled(),true);await click('csRun');await has('.kcard','K05');
 await click('csKB');await has('#modal','10');await L('#modal details').nth(7).locator('summary').click();await click('csTry','K08');await has('.kcard','K08');
 await click('qaTest');await has('#modal','72 / 72');await download('qacsv','qa.csv');await click('close');await download('csDownload','handoff.csv');
 await goto('studio');await is('#poster',true);await shot('creative','.studiogrid');
 const post=[['早餐场景','先试一小袋'],['好奇主角','让猫先尝一口'],['包装特写','沿袋口按一遍']];
 for(let i=0;i<3;i++){
   if(i===1)await click('cVariant',1);
   if(i===2){await click('cVariant',0);await click('cAngle',2)}
   await click('cArt',i);
   eq(await L('#cPoster').inputValue(),post[i][1]);
   const img=fs.readFileSync(await download('downloadPoster','海报0'+(i+1)+'-'+post[i][0]+'.png'));
   eq([img.readUInt32BE(16),img.readUInt32BE(20)],[1080,1350]);
 }
 await click('cChannel',2);await has('#editor','分镜脚本');await click('cChannel',0);await click('cAngle',0);
 await click('cRisk');eq(await L('#pDownload').isDisabled(),true);eq(await L('#cCopy').isDisabled(),true);await shot('audit','#audit');
 await click('cUndo');eq(await L('#pDownload').isDisabled(),false);await download('cFile','draft.txt');
 await click('cAI');await L('#newDraft').fill('oops');await click('cLoad');await has('#jsonErr','JSON');
 await click('cJSONExample');await click('cLoad');eq(await L('#cPoster').inputValue(),'先给好奇心一小袋');
 await click('cReset');await L('#cPoster').fill('100%好吃');eq(await A('downloadPoster').isDisabled(),true);
 await click('cReset');await click('cFacts');await has('#modal','P04');await click('close');
 await goto('pilot');await has('#pMetric','39.25');await has('#pMetric','1,855');
 const ratios=await p.locator('.hbars i span').evaluateAll(a=>a.map(x=>x.getBoundingClientRect().width/x.parentElement.getBoundingClientRect().width));
 assert.ok(ratios[0]>.99&&ratios[1]>.85&&ratios[1]<.9&&ratios[2]>.34&&ratios[2]<.38);
 await shot('pilot','.darkhero');
 await click('pPreset',0);await has('#pMetric','无法回收');await shot('conservative','.darkhero');
 await click('pPreset',1);await L('[data-m="rate"]').fill('0');await has('#pMetric','无法回收');
 await L('[data-m="0,3"]').fill('153');await L('[data-m="0,3"]').blur();eq(await L('[data-m="0,3"]').inputValue(),'100');
 await click('pReset');await has('#pMetric','39.25');await download('pFile','pilot.txt');
 await goto('guide');await shot('guide','.article');for(let i=0;i<5;i++){await click('gSelect',i);await has('.article','怎样验收')}
 await download('gFile','manual.md');await click('about');await has('#modal','虚构品牌');await p.keyboard.press('Escape');
 await goto('home');await has('.hero','三个');eq(err,[]);eq(requests,[]);
 console.log(JSON.stringify({browser:engine,mobile,checks:n,downloads:got.length,network:requests.length,jsErrors:err.length,result:'PASS'}));
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
