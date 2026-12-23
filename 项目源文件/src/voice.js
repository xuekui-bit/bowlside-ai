const classifier=E.mlp(D.model);
const vState={...E.analyse(D.reviews,classifier),filter:'all',page:0,custom:false,term:''};
const size=7;
function voice(){
 main.innerHTML=heads('01　/　产品与运营','评论洞察','把原话按主题归类。风险先转交，低分留给人工。',btn('模型评测','eval','','chart')+btn('导出明细','vExport','','dl')+btn('换一批评论','vImport','primary','import'))+
 '<div id="voiceboard"></div>'+handoff('把规格问题带到客服台，核对回答的出处。','desk','试试客服助手');
 vBoard();
}
function vBoard(){
 const st=vState, info=E.insight(st.rows);
 const {scoped,risk,groups,total,review,confirmed,safe}=info;
 const scope=st.filter==='scope';
 const show=st.filter.startsWith('group:')?st.filter.slice(6):'';
 el('voiceboard').innerHTML=`
 <div class="statusline"><span class="point"></span>${st.custom?'本次导入':'内置模拟留言'}　${total} 条　·　去重 ${st.duplicates} 条　·　脱敏替换 ${st.redacted} 条
 ${st.custom?btn('恢复样例','vReset','link','retry'):''}</div>
 <div class="vocgrid"><section class="panel distribution"><div class="split"><h2>普通留言的主题</h2><span class="sub">共 ${safe} 条</span></div>
 <div class="bars">${groups.length?groups.map(([l,n])=>`<button type="button" class="bar ${show===l?'selected':''}" data-a="vFilter" data-v="group:${l}" aria-pressed="${show===l}" title="筛选${l}"><span>${l}</span><i><b style="width:${n/groups[0][1]*100}%"></b></i><strong>${n}</strong></button>`).join(''):'<p class="empty">当前只有需优先转交的留言。</p>'}</div>
 <p class="fine">点击条形可筛选。高风险留言单列。每条取一个主主题，含待复核项。</p></section>
 <section class="panel insight"><div class="split"><small>原话线索　/　小份试吃</small>${ic('search',23)}</div>
 <div class="bignum">${scoped.length}<span> / ${total} 条</span></div>
 <h2>${scoped.length?'有人想先买一小袋。':'暂未检出明确的小袋需求。'}</h2>
 <p>${scoped.length?'“'+esc(scoped[0].text.slice(0,70))+'” <small>'+idname(scoped[0].id)+'</small>':'可继续检查不同说法，或导入更多留言。没有命中并不代表没有需求。'}</p>
 <div class="tools">${btn(scope?'查看全部':'看原话','vFilter','light','','data-v="'+(scope?'all':'scope')+'"')}${scoped.length?'<a href="#studio" data-a="vBrief">带到内容工坊 '+ic('arrow',16)+'</a>':''}</div></section></div>
 <div class="rowwarn ${risk.length?'caution':''}"><span>${ic('flag')}<strong>${risk.length} 条优先转交</strong>　${risk.length?'涉及健康、商品异常或越权请求。这里只做标记，无自动转单。':'当前没有命中风险词，请继续抽检。'}</span>${risk.length?btn('查看清单','vFilter','link','','data-v="risk"'):''}</div>
 <section id="evidence" class="panel evidence"><div class="split evidhead"><h2>原话与复核</h2><div class="tools">${btn('分析口径','vHelp','link','tip')}${btn('下载摘要','vReport','link','dl')}</div></div>
 <div class="split filterwrap"><div class="filters">${[['all','全部',total],['scope','小袋线索',scoped.length],['risk','优先转交',risk.length],['review','待复核',review],['done','已确认',confirmed],...(show?[[st.filter,show,groups.find(a=>a[0]===show)?.[1]||0]]:[])].map(([v,l,n])=>`<button data-a="vFilter" data-v="${v}" aria-pressed="${v===st.filter}">${l} <b>${n}</b></button>`).join('')}</div>
 <label class="search">${ic('search',16)}<input id="vTerm" placeholder="搜索原话" aria-label="搜索原话" maxlength="60" value="${esc(st.term)}"></label></div>
 <div id="rlist"></div></section>`;
 el('vTerm').oninput=e=>{st.term=e.target.value;st.page=0;vList()};
 vList();
}
function vList(){
 const st=vState;
 const pred={scope:r=>r.trial,risk:r=>!!r.risk,done:r=>r.confirmed,review:E.pending,all:()=>true}[st.filter] || (r=>!r.risk && r.label===st.filter.slice(6));
 const rows=st.rows.filter(r=>pred(r)&&r.text.toLowerCase().includes(st.term.trim().toLowerCase()));
 const pagesN=Math.ceil(rows.length/size)||1;
 st.page=Math.max(0,Math.min(pagesN-1,st.page));
 el('rlist').innerHTML=rows.length?`<div class="rhead"><span>编号</span><span>原始留言</span><span>主题 / 转交原因</span><span>状态</span><span>操作</span></div>
 ${rows.slice(st.page*size,st.page*size+size).map(r=>`<div class="reviewrow">
 <span class="id">${idname(r.id)}</span><div class="utter">${r.trial?'<span class="mini">小袋</span>':''}${esc(r.text)}</div><div>${tag(r.risk?r.risk.name:r.label,r.risk?'red':'blue')}</div>
 <span class="sub">${r.confirmed?'已确认':r.risk?'需转交':!r.model.valid?'字词不足':E.pending(r)?'待复核':fmt(r.model.score*100,1)+' 分'}</span>
 ${btn(r.confirmed?'修改':'复核','vEdit','link','','data-v="'+r.id+'" aria-label="复核 '+idname(r.id)+'"')}</div>`).join('')}
 <div class="split pager"><span>共 ${rows.length} 条　·　第 ${st.page+1} / ${pagesN} 页</span><div class="tools">${btn('上一页','vPage','tiny','',`data-v="-1" ${st.page?'':'disabled'}`)}${btn('下一页','vPage','tiny','',`data-v="1" ${st.page<pagesN-1?'':'disabled'}`)}</div></div>`:'<div class="empty">没有符合条件的留言。'+btn('清空筛选','vFilter','link','','data-v="all"')+'</div>';
}
function goEvidence(){el('evidence').scrollIntoView({block:'start',behavior:'instant'})}
actions.vFilter=v=>{
  Object.assign(vState,{page:0,term:'',filter:v===vState.filter?'all':v});vBoard();goEvidence();
};
actions.vPage=v=>{vState.page+=Number(v);vList();goEvidence()};
actions.vEdit=v=>{
 const r=vState.rows[Number(v)-1];
 const can=['待判断',...D.model.labels,'其他'];
 pop('复核 '+idname(r.id),`<blockquote>${esc(r.text)}</blockquote>
 ${r.risk?`<div class="notice bad"><strong>${r.risk.name} · ${r.risk.owner}</strong><p>${r.risk.note}</p>确认只表示已查看，风险标记始终保留。未连接真实工单系统。</div>`:
 `<p class="sub">模型推荐　${r.model.ranked.slice(0,2).map(q=>q.name+' '+fmt(q.score*100,1)+' 分').join('　/　')}</p>
 <label for="rCorrect">确认留言的主主题</label><select id="rCorrect">${can.map(s=>`<option ${s===r.label?'selected':''} ${s==='待判断'?'disabled':''}>${s}</option>`).join('')}</select>
 <label class="check"><input type="checkbox" id="rTrial" ${r.trial?'checked':''}>原文表达了小袋试吃意向</label>
 <p class="fine">更正只影响本次分析，不会自动改变模型权重。模型得分用于排序，不能当作正确率。</p>`}
 <div class="tools right">${btn('取消','close')}${btn(r.risk?'标记已查看':'确认并更新统计','vConfirm','primary','ok','data-v="'+r.id+'"')}</div>`);
};
actions.vConfirm=v=>{
 const r=vState.rows[Number(v)-1];
 if(!r.risk){
   if(el('rCorrect').value==='待判断'){el('rCorrect').focus();return}
   r.label=el('rCorrect').value;r.trial=el('rTrial').checked;
 }
 r.confirmed=true;modal.close();vBoard();toast(idname(r.id)+' 已记录，统计已更新');
};
actions.vHelp=()=>pop('分析口径',`<div class="prose">
<h3>普通主题</h3><p>对每条文本提取连续 1 至 3 个字的片段，用 NumPy 训练的 32 单元隐藏层网络选出主主题。模型得分按 0 到 100 展示，低于 75 分、已知字符覆盖低于 55% 或不足三个有效字符均提醒复核。超出范围的留言可手动转为「其他」。</p>
<h3>小袋线索</h3><p>原文同时出现小规格或试吃表达与意向词，并排除部分否定、错发等语境。分母为去重后的全部留言，优先转交项不计入分子。这是独立规则，和模型主题可能交叉。它只提示阅读顺序，不能推断购买率。</p>
<h3>优先转交</h3><p>健康反馈、商品异常和越权请求由关键词规则单列，可能错拦或漏检。待复核数含尚未确认的风险留言。确认后仍保留风险标记。</p>
<h3>数据处理</h3><p>粘贴前请自行去除隐私。工具会尝试替换手机号、长编号与邮箱，忽略空行，按去符号、统一大小写后的正文去重，保留首条。无法识别姓名或所有敏感信息。结果只在当前页面保留。</p></div>`);
actions.vImport=()=>{
 pop('导入一批评论',`<p class="hint">请使用脱敏文本，一行一条。最多 500 条，每条不超过 500 字。分析会替换当前列表，如需保留更正请先导出明细。</p>
 <label for="vPaste">粘贴留言</label><textarea rows="7" id="vPaste" placeholder="只有大袋吗？想先试一小包。&#10;封口条很方便。"></textarea>
 <div class="fileline"><label for="vFile">或选择 UTF-8 的 TXT / CSV 文件</label><input id="vFile" type="file" accept=".csv,.txt,text/csv,text/plain"></div>
 <p class="fine">CSV 支持 text、评论或内容列。仅在浏览器内分析，不会上传。</p>
 <p class="err" id="vErr" role="alert"></p><div class="tools right">${btn('取消','close')}${btn('开始分析','vRun','primary','chart')}</div>`);
 let parsed=null;
 el('vPaste').oninput=()=>{parsed=null;el('vFile').value='';el('vErr').textContent=''};
 el('vFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
   if(f.size>1048576)throw Error('文件超过 1 MB，请拆分后导入。');
   const raw=await f.text();
   if(raw.includes('\uFFFD'))throw Error('未能读取 UTF-8 文本，请检查编码。');
   parsed=/\.csv$/i.test(f.name)?E.parseCsv(raw):raw.split(/\r?\n/);
   el('vPaste').value=parsed.map(s=>s.replace(/[\r\n]+/g,' ')).join('\n');el('vErr').textContent='';
  }catch(error){parsed=[];el('vPaste').value='';el('vErr').textContent=error.message}
 };
 actions.vRun=()=>{
  const lines=(parsed||el('vPaste').value.split(/\r?\n/)).map(line=>line.trim()).filter(Boolean);
  if(!lines.length||lines.length>500||lines.some(l=>l.length>500)){el('vErr').textContent='请输入 1 至 500 条有效文本，单条最多 500 个字符。';return}
  Object.assign(vState,E.analyse(lines,classifier),{page:0,term:'',custom:true,filter:'all'});modal.close();vBoard();toast('已分析 '+vState.rows.length+' 条留言');
 };
};
actions.vReset=()=>{
 pop('恢复 48 条样例？',`<p class="hint">将替换当前导入和手工更正，已导出的文件不受影响。</p><div class="tools right">${btn('取消','close')}${btn('恢复样例','vSureReset','primary')}</div>`);
};
actions.vSureReset=()=>{Object.assign(vState,E.analyse(D.reviews,classifier),{page:0,term:'',custom:false,filter:'all'});modal.close();vBoard()};
actions.vExport=()=>save('碗边-评论复核.csv',E.csv([['编号','原文','模型主主题','模型原始分','当前主主题','小袋线索','优先转交','复核状态'],...vState.rows.map(r=>[idname(r.id),r.text,r.model.label,(r.model.score*100).toFixed(2),r.risk?'单列':r.label,r.trial?'是':'否',r.risk?.name||'',r.confirmed?'已确认':E.pending(r)?'待复核':'未抽检'])]),'text/csv;charset=utf-8');
actions.vReport=()=>{
 const s=E.insight(vState.rows);
 save('碗边-反馈摘要.txt',['碗边  /  评论分析摘要',vState.custom?'自导入文本 · 请复核脱敏':'虚构品牌 · 模拟留言','',
 '共 '+s.total+' 条，普通留言 '+s.safe+' 条，优先转交 '+s.risk.length+' 条，待复核 '+s.review+' 条（含未确认的转交项）。',
 '普通主题分布　'+s.groups.map(([l,n])=>l+' '+n).join('　'),'',
 '小袋意向线索 '+s.scoped.length+' 条（规则与人工确认，独立于主题）。',
 ...s.scoped.slice(0,6).map(r=>idname(r.id)+'  '+r.text),'',
 s.scoped.length?'建议由产品组核对原话，在真实样本上验证小袋试吃需求。':'当前未检出小袋线索，避免据此推断消费者偏好。',
 '先核查风险记录，再抽检普通留言。模拟结果不代表市场占比，不能推断转化。'].join('\r\n'));
};
actions.vBrief=()=>{
 const s=E.insight(vState.rows);
 studioState.angle=0;studioState.v=0;studioState.ch=0;studioState.art=0;
 studioState.evidence=s.scoped.length?{n:s.scoped.length,total:s.total,custom:vState.custom,ids:s.scoped.slice(0,4).map(r=>idname(r.id)).join('、')}:null;
 location.hash='studio';
};
actions.eval=()=>{
 const m=D.metrics,t=m.model;
 pop('评论模型 · 留出测试',`<div class="split"><b>${m.train_size} 条训练　/　${t.total} 条测试</b>${tag('均为合成中文语料','blue')}</div>
 ${steps([[pct(t.correct,t.total),'主主题准确率 · '+t.correct+' / '+t.total],[t.macro_f1.toFixed(3),'六类宏平均 F1'],[pct(m.keyword.correct,t.total),'简单关键词对照']])}
 <h3>复核阈值会改变什么？</h3>
 <p class="hint">拖动阈值，重算同一组测试句。这里的“通过”仅指分数和字符条件达标，尚未经过人工确认。</p>
 <label class="range"><input type="range" id="evalT" min="45" max="95" value="75" step="5" aria-label="复核阈值"><b id="evalNum">75 分</b></label>
 <div id="evalResult"></div><details open><summary>改几个字，看看模型怎么判断</summary>
  <label for="probeText" class="fine">试着删去“试吃的”，或输入自己的句子，结果会在本机更新。</label>
  <input id="probeText" maxlength="180" value="漏寄了试吃的小样">
  <div class="examples probe">${['漏寄了试吃的小样','漏寄了小样','漏寄了一件'].map((s,i)=>`<button type="button" data-a="probe" data-v="${i}">${s}</button>`).join('')}</div>
  <div id="probeOut"></div></details>
  <details open><summary>看看仍会漏过的错误</summary><div id="failed"></div></details>
 <details><summary>六类结果与方法</summary>
 <div class="resgrid">${m.labels.map((l,i)=>`<div><span>${l}</span><strong>F1　${t.f1[i].toFixed(3)}</strong></div>`).join('')}</div>
 <p class="fine">均衡六分类，每类训练 64 条、测试 16 条。特征为字符片段及文档频率权重，模型为 32 单元隐藏层的多层感知机。阈值来自训练集四折交叉验证，测试集不参与训练或选阈值。简单词表按命中数投票，同分默认靠前类。各类均由同一生成流程撰写，句式可能相似，仅用于原型比较。</p></details>
 <div class="tools right">${btn('导出 96 条预测','evalDownload','','dl')}${btn('完成','close','primary')}</div>`,true);
 const preds=D.tests.map(r=>({...r,m:classifier(r.text)}));
 function calc(){
  const threshold=Number(el('evalT').value);el('evalNum').textContent=threshold+' 分';
  const pass=preds.filter(r=>r.m.valid&&r.m.score>=threshold/100),errs=pass.filter(r=>r.m.label!==r.truth).sort((a,b)=>b.m.score-a.m.score);
  el('evalResult').innerHTML=steps([[preds.length-pass.length,'进入复核 / '+preds.length+' 条'],[pass.length,'通过阈值'],[errs.length,'通过但仍错分']],'compact');
  el('failed').innerHTML=errs.length?errs.slice(0,4).map(r=>`<div class="errcase"><span>${esc(r.text)}</span><small>${fmt(r.m.score*100,1)} 分　${r.m.label} → 应为${r.truth}</small></div>`).join(''):'<p>这批通过的样本未见错误。请保留抽检。</p>';
  actions.evalDownload=()=>save('碗边-测试明细-'+threshold+'分.csv',E.csv([['id','测试句','标注','预测','分数','进入复核'],...preds.map(r=>[r.id,r.text,r.truth,r.m.label,(r.m.score*100).toFixed(3),!r.m.valid||r.m.score<threshold/100?'是':'否'])]),'text/csv;charset=utf-8');
 }
 function probe(){
  const text=el('probeText').value.trim(), r=classifier(text);
  const risk=E.guard(text);
  const tip=risk?'优先转交 · '+risk.name:!r.valid?'有效字符不足，建议人工判断':r.score<Number(el('evalT').value)/100?'低于当前阈值，进入复核':'通过当前分数线，仍需抽检';
  el('probeOut').innerHTML=!text?'<p class="fine">请输入一句中文评论。</p>':
  '<div class="resgrid probs">'+r.ranked.map((item,i)=>`<div class="${i===0?'highest':''}"><span>${item.name}</span><strong>${fmt(item.score*100,1)} 分</strong></div>`).join('')+'</div><p class="fine">'+esc(tip)+'。分数只反映模型对这句话的偏好。</p>';
 }
 actions.probe=(v,t)=>{el('probeText').value=t.textContent;probe()};
 el('probeText').oninput=probe;
 el('evalT').oninput=()=>{calc();probe()};calc();probe();
};
