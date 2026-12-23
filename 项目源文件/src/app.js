'use strict';
const E=BowlEngine, B=BowlBusiness, D=BOWL_DATA;
const $=(q,root=document)=>root.querySelector(q), all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const el=s=>document.getElementById(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=(n,d=0)=>Number(n).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=(a,b,d=1)=>b?fmt(100*a/b,d)+'%':'—';
const pad=n=>String(n).padStart(2,'0');
const idname=n=>'R'+String(n).padStart(2,'0');
const logo=`<svg width="45" height="44" viewBox="0 0 48 44" aria-hidden="true">
  <path d="M7 21 8 6Q8 3 11 5L20 11Q24 10 28 11L37 5Q40 3 40 6L41 21" fill="currentColor"/>
  <path d="M3 23h42q-2 16-21 16T3 23" fill="currentColor"/><path d="M15 39h18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
  <path d="M17 16v2m14-2v2" stroke="#fff9ec" stroke-width="3.2" stroke-linecap="round"/><path d="m21 17 3 3 3-3" fill="#ffb031"/></svg>`;
const paths={
  arrow:'M4 12h16m-7-7 7 7-7 7', up:'M6 18 18 6M6 6h12v12', down:'M5 8l7 7 7-7',x:'M6 6l12 12M6 18 18 6',
  dl:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',import:'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',copy:'M8 8h12v13H8zM16 8V3H3v13h5',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15',
  spark:'M12 2C11 8 10 10 3 12c7 2 8 4 9 10 1-6 2-8 9-10-7-2-8-4-9-10Z',
  tip:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5m0-9v.5',back:'M19 12H5m7-7-7 7 7 7',
  ok:'m4 12 5 5L20 6',flag:'M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0',
  search:'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 5 5',retry:'M4 5v6h6M4 11a8 8 0 1 1 1 6',
  chart:'M4 20V10m8 10V4m8 16v-7',edit:'m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z',
  play:'M8 4v16l12-8Z',eye:'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  lock:'M5 10h14v10H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v1',
};
function ic(key='arrow',s=18){return `<svg class="icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`}
function btn(label,act,kind='',icon='',extra=''){
  return `<button type="button" class="btn ${kind}" data-a="${act}" ${extra}>${icon?ic(icon,17):''}${label}</button>`
}
function tag(t,c=''){return `<span class="tag ${c}">${esc(t)}</span>`}
function picture(id,alt,cls=''){return `<img class="${cls}" src="${D.images[id]}" alt="${esc(alt)}" decoding="async">`}
const actions={};
const main=el('main'), modal=el('modal');
let current='home', toastId;
function toast(s){
 const t=$('.toast');if(modal.open){let tip=el('modalTip');if(!tip){tip=document.createElement('div');tip.id='modalTip';tip.className='toast intip';tip.setAttribute('role','status');modal.append(tip)}tip.textContent=s;tip.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>tip.hidden=true,2800);return} t.textContent=s;t.hidden=false;clearTimeout(toastId);
 toastId=setTimeout(()=>{t.hidden=true},3200);
}
function pop(title,body,wide=false){
  modal.className=wide?'wide':'';
  modal.innerHTML=`<header class="modalhead"><h2 id="modaltitle">${title}</h2><button type="button" data-a="close" class="close" aria-label="关闭">${ic('x',22)}</button></header><div class="modalbody">${body}</div>`;
  if(!modal.open)modal.showModal();
  document.body.classList.add('locked');modal.scrollTop=0;
}
function closeModal(){modal.close()}
actions.close=closeModal;
modal.addEventListener('close',()=>document.body.classList.remove('locked'));
modal.addEventListener('click',e=>{if(e.target===modal){const p=modal.getBoundingClientRect();if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)modal.close()}});
function save(name,content,mime='text/plain;charset=utf-8'){
  const blob=content instanceof Blob?content:new Blob([content],{type:mime});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  a.style.display='none';(modal.open?modal:document.body).append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
async function copy(s){
  try{await navigator.clipboard.writeText(s);toast('已复制到剪贴板');return true}catch{}
  const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;left:-5000px;top:0';
  (modal.open?modal:document.body).append(t); t.select();
  let ok=false;
  try{ok=document.execCommand('copy')}catch{}
  t.remove();
  if(ok)toast('已复制到剪贴板');
  else {pop('手动复制',`<label for="rawtext">浏览器限制了自动复制，已为你选中内容。</label><textarea readonly rows="10" id="rawtext">${esc(s)}</textarea>`);el('rawtext').select()}
  return ok;
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-a]');
 if(!target||target.disabled)return;
 const action=actions[target.dataset.a];if(action){e.preventDefault();action(target.dataset.v,target,e)}
});
function heads(kicker,title,desc,side=''){
  return `<div class="head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${desc}</p></div><div class="tools">${side}</div></div>`
}
function steps(facts,cls=''){
 return `<div class="strip ${cls}">${facts.map(([val,cap])=>`<div><strong>${val}</strong><span>${cap}</span></div>`).join('')}</div>`;
}
function seg(items,active,action,cls=''){
 return `<div class="seg ${cls}">${items.map((s,i)=>`<button data-a="${action}" data-v="${i}" aria-pressed="${active===i}">${s}</button>`).join('')}</div>`
}
function handoff(note,link,title){
 return `<aside class="next"><span>${note}</span><a href="#${link}">${title} ${ic()}</a></aside>`
}
const pages={home:'作品总览',voice:'评论洞察',desk:'客服助手',studio:'内容工坊',pilot:'试点测算',guide:'案例手册'};
function nav(){
 el('bar').innerHTML=`<a href="#home" aria-label="碗边作品总览" class="brand">${logo}<span>碗边<b>BOWLSIDE</b></span></a>
   <nav aria-label="项目">${Object.entries(pages).map(([id,name])=>`<a ${current===id?'aria-current="page"':''} href="#${id}" aria-label="${name}"><span>${name}</span><b aria-hidden="true">${({home:'总览',voice:'评论',desk:'客服',studio:'内容',pilot:'测算',guide:'手册'})[id]}</b></a>`).join('')}</nav>
   ${btn('演示路线','tour','navbtn','play')}`;
 const a=$('nav [aria-current]');if(a&&a.parentElement.scrollWidth>a.parentElement.clientWidth)a.parentElement.scrollLeft=a.offsetLeft-a.parentElement.offsetLeft-45;
}
function home(){
 const cards=[
 ['voice','review','橘猫在看长长的购物小票','产品与运营','评论洞察','从 48 条留言中找到试吃需求。回看原话，纠正分类。'],
 ['desk','phone','橘猫靠近听筒','客户服务','客服助手','查规格、找依据。遇到疑似异物，交给人工核查。'],
 ['studio','scene','猫在早餐台旁看着碗边试吃装','品牌与内容','内容工坊','同一份资料写三种渠道稿。检查夸大说法，导出海报。']
 ];
 main.innerHTML=`
 <section class="hero">
   <div class="intro">
     <p class="eyebrow"><i></i> 宠物食品　/　AI 应用作品集</p>
     <h1>一条评论，<br>三个 <span>AI</span> 应用。</h1>
     <p class="pitch">“大袋怕吃不完，有没有小包装？”<br>从这句留言开始，找出选购顾虑，给出有依据的客服回复，再做一组试吃装广告。</p>
     <div class="tools"><a class="btn primary large" href="#voice">从评论开始 ${ic()}</a><button class="textbtn" data-a="eval">查看模型评测 ${ic('up',16)}</button></div>
   </div>
   <div class="heroart">${picture('hero','橘白猫仰头盯着蓝色背景里的一粒猫粮')}<span class="imprint">BOWLSIDE <i></i> 物料 01</span><div class="seal" aria-label="200 克试吃装"><strong>200<span>g</span></strong><small>试吃装</small></div></div>
 </section>
 <div class="sectionhead"><h2>三个项目，现场可试</h2><span>虚构品牌 · 模拟业务数据</span></div>
 <section class="projects">${cards.map(([id,img,alt,team,title,text],i)=>`<a href="#${id}" class="project"><div class="projart ${id}">${picture(img,alt)}<b>0${i+1}</b></div>
 <div class="projecttitle"><div><small>${team}</small><h3>${title}</h3></div><span>${ic('up',22)}</span></div><p>${text}</p></a>`).join('')}</section>
 <section class="lower"><div><small>04　/　管理汇报</small><h2>节省的时间，值回成本吗？</h2><p>改变覆盖率和复核耗时，比较三个投入方案。</p><a href="#pilot">打开试点测算 ${ic()}</a></div>
 <div><small>05　/　团队复用</small><h2>把一次演示交给下一位同事。</h2><p>查看操作步骤、可复制的提示词与失败案例。</p><a href="#guide">翻阅案例手册 ${ic()}</a></div></section>
 ${D.byline?'<div class="byline">'+esc(D.byline)+'</div>':''}`;
}
actions.tour=()=>pop('三分钟演示路线',`<p class="hint">每一步都可独立打开。演示数据为虚构案例，所有输入仅在当前页面处理。</p>
 <div class="tour">${[
  ['voice','00:00','找证据','点「小袋线索」看原话，再从「待复核」里纠正一条主题。'],
  ['desk','00:45','测试边界','先问规格，再试「猫吃完吐了两次」，比较引用和转交路径。'],
  ['studio','01:25','做一张海报','切换渠道，输入「保证爱吃」看检查结果，修正后下载 PNG。'],
  ['pilot','02:15','判断要不要做','比较基准与保守情景，检查含复核的总耗时。'],
  ['guide','02:50','交给团队','带走可复用的提示词与验收清单。']
 ].map(([id,t,title,desc])=>`<a href="#${id}"><b>${t}</b><span><strong>${title}</strong><small>${desc}</small></span>${ic()}</a>`).join('')}</div>
 <p class="hint">离线版没有接入店铺或在线大模型。刷新会清除临时输入，重要结果请先导出。</p>`);
function route(){
 if(modal.open)modal.close();
 const hash=location.hash.slice(1);
 if(hash==='main'){main.focus();return}
 current=Object.hasOwn(pages,hash)?hash:'home';
 document.title=(current==='home'?'AI 应用作品集':pages[current])+' · 碗边 BOWLSIDE';
 nav(); ({home,voice,desk,studio,pilot,guide})[current]();
 window.scrollTo(0,0);main.focus({preventScroll:true});
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();route()}});
window.addEventListener('hashchange',route);
