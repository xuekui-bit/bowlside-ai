const studioState={ch:0,angle:0,v:0,art:0,evidence:null,drafts:{},checked:false};
const artNames=['早餐场景','好奇主角','包装特写'];
const gallery={};
for(const id of ['hero','scene','pack']){const im=new Image();im.src=D.images[id];gallery[id]=im}
const draftKey=()=>[studioState.ch,studioState.angle,studioState.v].join('-');
function getDraft(){
 const st=studioState,k=draftKey();
 return st.drafts[k]||=( {...B.brief(st.ch,st.angle,st.v)} );
}
function studio(){
 const st=studioState;
 main.innerHTML=heads('03　/　品牌与内容','内容工坊','选场景、改稿、核对产品事实。AI 生成的底图配合可编辑排版，海报由本机导出。',btn('产品事实卡','cFacts','','book')+btn('与大模型协作','cAI','primary','spark'))+
 `${st.evidence?`<div class="notice slim">来自${st.evidence.custom?'导入留言':'模拟留言'}的选题　·　${st.evidence.total} 条中有 ${st.evidence.n} 条小袋线索，参考 ${st.evidence.ids}。只带入选题，不传递原文。 ${btn('移除','cDisconnect','link')}</div>`:''}
 <div class="studiogrid"><aside class="panel posterpane">
 <div class="split"><h2>海报预览</h2><span class="sub">1080 × 1350 px</span></div>
 <div class="posterbody"><canvas id="poster" width="1080" height="1350" aria-label="碗边试吃装海报预览"></canvas></div>
 <div class="thumbs">${['scene','hero','pack'].map((k,i)=>`<button data-a="cArt" data-v="${i}" aria-pressed="${st.art===i}">${picture(k,artNames[i])}${artNames[i]}</button>`).join('')}</div>
 ${btn('下载海报 PNG','downloadPoster','primary full','dl','id="pDownload"')}
 <p class="fine">AI 概念图 · 虚构产品。海报显示短标题与固定产品信息，渠道稿单独导出。</p>
 </aside>
 <div><section class="panel editing"><div class="split"><h2>渠道稿</h2>${btn('还原当前稿','cReset','link','retry')}</div>
 <div class="field"><span>发布场景</span>${seg(B.channels,st.ch,'cChannel')}</div>
 <div class="field"><span>选题角度</span>${seg(B.angles,st.angle,'cAngle')}</div>
 <div class="field"><span>草稿版本</span>${seg(['A　直接提问','B　生活切入'],st.v,'cVariant')}</div>
 <div class="line"></div>
 <div id="editor"></div>
 </section></div></div>`+handoff('营销稿件同样需要复核成本。把它纳入月度测算。','pilot','测算投入与回报');
 cEditor();
}
function cEditor(){
 const st=studioState, draft=getDraft();
 el('editor').innerHTML=`
 <div class="split"><label for="cPoster">海报短标题</label><small class="sub" id="posterLen"></small></div>
 <input id="cPoster" value="${esc(draft.poster)}" maxlength="24">
 <label for="cTitle">渠道标题</label><input id="cTitle" value="${esc(draft.title)}" maxlength="84">
 <div class="split"><label for="cBody">${st.ch===2?'分镜脚本':'渠道正文'}</label><small class="sub" id="bodyLen"></small></div><textarea id="cBody" rows="7" maxlength="1200">${esc(draft.body)}</textarea>
 <div class="fine editNote">离线稿使用预写内容，可在上方「与大模型协作」导入新稿。每个版本的修改会在本页暂存。</div>
 <div id="audit" role="status"></div>
 <div class="tools copytools">${btn('测试风险句','cRisk','link','flag')}${btn('导出文案','cFile','','dl','id="cFile"')}${btn('复制文案','cCopy','ink','copy','id="cCopy"')}</div>`;
 for(const [id,k] of [['cPoster','poster'],['cTitle','title'],['cBody','body']]){
  el(id).oninput=e=>{draft[k]=e.target.value;st.checked=false;cUpdate()};
 }
 cUpdate();
}
function cUpdate(){
 const d=getDraft(), issues=B.audit(d);
 el('posterLen').textContent=[...d.poster].length+' / 12';
 el('bodyLen').textContent=d.body.length+' / 1200';
 el('audit').innerHTML=issues.length?`<div class="notice bad"><strong>${ic('flag',16)}　发现 ${issues.length} 个待核实点</strong><ul>${issues.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>${d.body.includes('保证爱吃，三天改善软便。')?btn('移除测试句','cUndo','link','retry'):''}</div>`:
 `<div class="notice good"><strong>${ic('ok',16)}　未命中已知风险规则</strong><p>已核对常见规格、功效和交易词。规则可能漏检，发布前仍须人工核对产品资料和图片。</p></div>`;
 for(const id of ['pDownload','cFile','cCopy'])el(id).disabled=!!issues.length;
 drawPoster();
}
function drawPoster(){
 const canvas=el('poster');if(!canvas)return;
 const id=['scene','hero','pack'][studioState.art], im=gallery[id];
 if(!im.complete||!im.naturalWidth){im.addEventListener('load',()=>{if(el('poster')===canvas)drawPoster()},{once:true});return}
 const ctx=canvas.getContext('2d'), w=1080,h=1350;
 const blue='#2041dd',ink='#131e41',milk='#fff9e9',orange='#ff642c';
 const title=getDraft().poster.trim();
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
 function txt(s,x,y,sz,color,weight=700,max=960,align='left',family='"Microsoft YaHei","PingFang SC","Noto Sans SC",Arial,sans-serif'){
   ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';
   let size=sz;ctx.font=weight+' '+size+'px '+family;
   if(ctx.measureText(s).width>max){size*=max/ctx.measureText(s).width;ctx.font=weight+' '+size+'px '+family}
   ctx.fillText(s,x,y,max);return ctx.measureText(s).width;
 }
 function cover(x,y,width,height){
   const scale=Math.max(width/im.width,height/im.height), sw=width/scale,sh=height/scale;
   ctx.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,x,y,width,height);
 }
 function wordmark(x,y,c,s=39){txt('BOWLSIDE',x,y,s,c,900,440,'left','"Arial Black",Arial,sans-serif')}
 function sub(x,y,c){txt('碗边  /  鸡肉味成猫干粮    200 g 试吃装',x,y,33,c,600,912)}
 ctx.clearRect(0,0,w,h);
 if(id==='scene'){
   cover(0,0,w,h);
   wordmark(65,91,ink,39);
   txt('鸡肉味成猫干粮',1015,89,28,ink,500,360,'right');
   const tw=txt(title,57,275,143,blue,900,892);
   dot(73+tw+20,257,19,orange);
   rect(64,324,76,6,ink);txt('碗边试吃装    /    200 g',162,341,39,ink,700);
   txt('AI 概念图    ·    虚构品牌',1010,1306,22,ink,500,500,'right');
 }else if(id==='hero'){
   rect(0,0,w,h,milk);cover(0,310,w,1040);
   wordmark(64,74,blue,40);
   txt('碗边　/　试吃装',1016,72,30,blue,700,520,'right');
   let tw=txt(title,56,222,138,ink,900,902);dot(81+tw,204,18,orange);
   rect(0,1254,w,96,blue);sub(50,1315,milk);
   txt('AI 概念图',1030,1312,24,milk,500,280,'right');
 }else{
   rect(0,0,w,h,blue);
   wordmark(52,78,milk,44);txt('碗边  /  200 g',1026,75,36,milk,700,520,'right');
   let tw=txt(title,47,237,138,milk,900,905);dot(tw+82,220,18,'#ffbc49');
   cover(53,300,765,951);
   ctx.save();ctx.translate(882,309);ctx.rotate(Math.PI/2);
   txt('200 g',0,0,148,milk,900,560,'left','"Arial Black",Arial,sans-serif');
   txt('CHICKEN',940,-28,73,milk,900,420,'right','Arial,sans-serif');ctx.restore();
   txt('鸡肉味成猫干粮　·　试吃装',54,1312,33,milk,700,740);
   txt('AI 概念图',1021,1312,24,milk,500,240,'right');
 }
}
['cChannel','cAngle','cVariant'].forEach((a,i)=>actions[a]=v=>{
 const st=studioState, key=['ch','angle','v'][i];st[key]=+v;
 if(key==='angle')st.art=[0,2,2][+v];
 const y=window.scrollY;studio();window.scrollTo(0,y);
});
actions.cArt=v=>{studioState.art=+v;all('[data-a="cArt"]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===+v)));drawPoster()};
actions.cReset=()=>{delete studioState.drafts[draftKey()];cEditor();toast('已恢复该版本的原稿')};
actions.cDisconnect=()=>{studioState.evidence=null;studio()};
actions.cRisk=()=>{
 let d=getDraft();const test='保证爱吃，三天改善软便。';
 if(!d.body.includes(test)){if(d.body.length+test.length+1>1200){toast('正文过长，无法插入测试句');return}d.body+='\n'+test;cEditor()}
 el('audit').scrollIntoView({block:'center'});
};
actions.cUndo=()=>{const d=getDraft();d.body=d.body.replace(/\n?保证爱吃，三天改善软便。/,'');cEditor()};
actions.cFacts=()=>pop('碗边 · 产品事实卡',facts()+'<p class="hint">试吃装为虚构产品。所有图像仅为视觉草案，袋身文字与细节需以最终设计稿为准。</p>');
actions.cAI=()=>{
 const st=studioState,p=B.prompt(D.product,st.ch,st.angle,st.v);
 pop('与大模型协作',`<p class="hint">可选步骤。复制任务给你使用的对话模型，把返回的 JSON 粘回下方再审核。提示词只包含虚构商品资料，不会携带原始评论。此页面不联网。</p>
 <div class="split"><h3>01　复制任务</h3>${btn('复制提示词','cPromptCopy','tiny','copy')}</div><pre>${esc(p)}</pre>
 <h3>02　导入回复</h3><p class="fine">会替换当前版本，不会改动其他稿件。请在导入后继续检查风险提示。</p>
 <textarea id="newDraft" rows="5" aria-label="导入 JSON" placeholder='{"poster":"先试一小袋","title":"…","body":"…"}'></textarea>
 <p id="jsonErr" class="err" role="alert"></p>
 <div class="tools right">${btn('填入示例','cJSONExample')}${btn('导入并检查','cLoad','primary','import')}</div>`,true);
 actions.cPromptCopy=()=>copy(p);
};
actions.cJSONExample=()=>{el('newDraft').value=JSON.stringify({poster:'先给好奇心一小袋',title:'第一次见面，先小小地打个招呼',body:'猫凑在碗边看，铲屎官在两种规格之间犹豫。\n碗边鸡肉味成猫干粮，有 200 g 试吃装，也有 1.5 kg 常规装。先看小袋，再决定下一袋。'},null,2)};
actions.cLoad=()=>{
 try{studioState.drafts[draftKey()]=B.parseDraft(el('newDraft').value);modal.close();cEditor();toast('已导入新稿并检查规则')}
 catch(e){el('jsonErr').textContent=e.message}
};
const fileStem=()=>['碗边',B.channels[studioState.ch],B.angles[studioState.angle],studioState.v?'B':'A'].join('-');
actions.downloadPoster=()=>{
 if(B.audit(getDraft()).length)return;
 if(!gallery[['scene','hero','pack'][studioState.art]].naturalWidth){toast('图片正在加载，请稍后再试');return}
 const name=fileStem()+'-'+artNames[studioState.art]+'.png';
 el('poster').toBlob(blob=>{if(!blob){toast('未能生成文件，请在新版浏览器中重试');return}save(name,blob)},'image/png');
};
const draftText=()=>getDraft().title+'\n\n'+getDraft().body;
actions.cCopy=()=>{if(!B.audit(getDraft()).length)copy(draftText())};
actions.cFile=()=>{if(!B.audit(getDraft()).length)save(fileStem()+'.txt',draftText()+'\n\n海报标题　'+getDraft().poster+'\n\n碗边 · 虚构品牌创意稿，发布前须人工复核。')};
