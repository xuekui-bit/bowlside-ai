let plan=structuredClone(B.plans[1]);
const mat=(x,k)=>fmt(x,Number.isInteger(x)?0:k);
const periods=[
 ['第 1–2 天','标出人工基线','运营与客服各抽 50 条已脱敏历史任务，记录每条从打开到完成的总时间、返工和错误类型。'],
 ['第 3–5 天','让两组交叉试用','同一批样本由另一位同事用工具处理，交叉轮换人员。风险项全部复核，普通项再随机抽检。'],
 ['第 6–10 天','比较后再决定','负责人盲审两版结果，逐条配对比较耗时中位数、返工率与错分。先处理风险漏转，再决定是否继续。']
];
function pilot(){
 main.innerHTML=heads('04　/　管理汇报','这项试点，值得做吗？','调整下方假设，把人工复核、返工和工具成本一起算进去。所有金额均为情景测算。',btn('查看公式','pFormula','','tip')+btn('下载一页简报','pFile','primary','dl'))+
 `<div class="panel darkhero"><div class="split"><div class="eyebrow">月度测算　/　假设值</div>${seg(B.plans.map(p=>p.name),B.plans.findIndex(p=>p.name===plan.name),'pPreset','inverse')}</div>
 <div id="pMetric" aria-live="polite"></div></div>
 <div class="pilotgrid"><section class="panel"><div class="split"><h2>业务量与处理时间</h2>${btn('重置','pReset','link','retry')}</div>
 <p class="fine">件数按月。两列耗时均为每件分钟数，覆盖率指能使用工具的比例。</p>
 <div class="matrix"><div class="mhead"><span>任务</span><span>件数</span><span>原耗时</span><span>含复核</span><span>覆盖 %</span></div>
 ${plan.rows.map((row,i)=>`<div class="mrow"><b>${B.work[i]}</b>${row.map((x,j)=>`<label><span>${['件数','原耗时','含复核','覆盖 %'][j]}</span><input type="number" min="0" step="${j===0||j===3?1:0.1}" max="${[1000000,1440,1440,100][j]}" aria-label="${B.work[i]} ${['件数','原耗时','含复核','覆盖率'][j]}" data-m="${i},${j}" value="${x}"></label>`).join('')}</div>`).join('')}</div>
 <div class="rateinputs">${[['rate','每小时价值 / 元'],['cost','每月工具费 / 元'],['setup','一次投入 / 元']].map(([k,l])=>`<label>${l}<input type="number" min="0" step="1" max="10000000" value="${plan[k]}" data-m="${k}"></label>`).join('')}</div>
 <p class="fine">如新增复核比原流程更慢，节省工时和净值可为负数。所有输入只保存在本次会话。</p></section>
 <section class="panel"><h2>每月可释放工时</h2><div id="pBars"></div></section></div>
 <div class="sectionhead"><h2>先用两周验证</h2><span>拟定方案 · 10 个工作日</span></div>
 <div class="timeline">${periods.map(([t,h,p])=>`<section><small>${t}</small><h3>${h}</h3><p>${p}</p></section>`).join('')}</div>
 <div class="notice slim bad">建议停止条件　·　发现健康或质量风险漏转、敏感信息外泄、无依据承诺，立即暂停对应流程并回查。</div>`+
 handoff('把原型交给运营、客服和内容团队。','guide','使用案例手册');
 all('[data-m]').forEach(input=>{
  input.oninput=()=>{
    let x=Number(input.value);
    if(!Number.isFinite(x))x=0;
    x=Math.round(Math.max(0,Math.min(+input.max,x))/Number(input.step))*Number(input.step);
    const [k,j]=input.dataset.m.split(',');
    if(j==null)plan[k]=x;else plan.rows[+k][+j]=+x.toFixed(2);
    plan.name='自定义';all('[data-a="pPreset"]').forEach(b=>b.setAttribute('aria-pressed','false'));pResult();
  };
  input.onchange=()=>{const [k,j]=input.dataset.m.split(',');input.value=j==null?plan[k]:plan.rows[+k][+j]};
 });
 pResult();
}
function pText(m){
 if(m.h<=0)return '辅助流程没有节省工时，先检查复核与返工环节。';
 if(m.net<=0)return '工时折算价值不足以覆盖每月工具费，建议暂停扩量。';
 return '当前假设下可覆盖月费。建议先做小范围对照，验证工时能否真正释放。';
}
function pResult(){
 const m=B.estimate(plan),max=Math.max(...m.rows.map(r=>Math.abs(r.hours)),.01);
 el('pMetric').innerHTML=steps([[mat(m.h,2)+' h','每月净节省工时'],['¥ '+mat(m.gross,2),'工时折算价值'],['¥ '+mat(m.net,2),'扣除月费后价值'],[m.payback===null?'无法回收':m.payback===0?'无需回收':m.payback<.01?'< 0.01 月':fmt(m.payback,2)+' 月','一次投入回收期']])+
 `<div class="split pnote"><b>${pText(m)}</b><small>工时折算价值不等于现金收益。</small></div>`;
 el('pBars').innerHTML='<div class="hbars">'+m.rows.map((r,i)=>`<div><div class="split"><b>${B.work[i]}</b><strong>${mat(r.hours,2)} h</strong></div><i><span style="width:${Math.abs(r.hours)/max*100}%;background:${r.hours<0?'#da5625':'var(--blue)'}"></span></i></div>`).join('')+
 '</div><div class="line"></div><div class="split"><span>原总工时</span><b>'+mat(m.old,2)+' h</b></div><div class="split"><span>辅助后总工时</span><b>'+mat(m.old-m.h,2)+' h</b></div><p class="fine">'+(m.minRate===null?'无正向节省工时。':'覆盖月费所需的最低工时价值约为 '+fmt(m.minRate,2)+' 元 / 小时。')+'</p>';
}
actions.pPreset=v=>{plan=structuredClone(B.plans[+v]);pilot()};
actions.pReset=()=>actions.pPreset(1);
actions.pFormula=()=>pop('测算口径',`<div class="prose">
 <h3>先算时间</h3><p>各任务的月节省工时 = 月件数 × 覆盖率 ×（原单件分钟 − 含复核的辅助分钟）÷ 60。未覆盖的任务保留原耗时。只统计互不重叠的任务。</p>
 <h3>再算投入</h3><p>每月净值 = 总节省工时 × 单小时价值 − 每月工具费。回收期 = 一次投入 ÷ 正的每月净值。初始投入不重复计入月费。未计利息和税费。</p>
 <h3>怎样验证</h3><p>提取真实任务后应独立计时。把等待、修改、质检和培训时间算进去。工时折算只代表潜在再分配价值，不能当成利润或节约的工资。</p></div>`);
actions.pFile=()=>{
 const m=B.estimate(plan);
 save('碗边-试点测算-'+plan.name+'.txt',['碗边   /   AI 工具试点简报　·　'+plan.name+'情景','虚构品牌。以下均为假设值，无实际上线数据。','',pText(m),'',
 '月工时变化　'+fmt(m.old,2)+' h  →  '+fmt(m.old-m.h,2)+' h，释放 '+fmt(m.h,2)+' h',
 '工时折算　¥'+fmt(m.gross,2)+'，扣月费后 ¥'+fmt(m.net,2)+'，不等于现金收益。',
 '回收期　'+(m.payback===null?'无法回收':fmt(m.payback,2)+' 个月'),'',
 '假设　月件数 × 覆盖率 ×（单件分钟 − 含复核分钟）÷ 60',
 ...plan.rows.map(([q,a,b,c],i)=>B.work[i]+'　'+q+' × '+c+'% × ('+a+' − '+b+') ÷ 60 = '+fmt(m.rows[i].hours,2)+' h'),
 '时薪折算 ¥'+plan.rate+'　工具月费 ¥'+plan.cost+'　一次投入 ¥'+plan.setup,'',
 ...periods.map(([p,t,h])=>p+'  '+t+'  '+h),'',
 '健康或质量风险漏转、隐私泄露或无依据承诺均触发暂停和复盘。'].join('\r\n'));
};
