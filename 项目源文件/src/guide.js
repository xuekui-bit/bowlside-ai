let guideIndex=0;
function guide(){
 const g=D.guide[guideIndex];
 main.innerHTML=heads('05　/　团队复用','AI 使用案例手册','把输入、操作、失败案例和验收标准放在同一页。选一项任务即可开始。',btn('项目说明','about','','tip')+btn('下载完整手册','gFile','primary','dl'))+
 `<div class="guidegrid"><aside class="guidelist">${D.guide.map((a,i)=>`<button data-a="gSelect" data-v="${i}" aria-pressed="${i===guideIndex}"><small>0${i+1}　${a.team}</small><b>${a.title}</b></button>`).join('')}</aside>
 <section class="panel article"><div class="split"><div class="eyebrow">0${guideIndex+1}　/　${g.team}</div><a class="textbtn" href="#${g.to}">打开${g.dest} ${ic('up',15)}</a></div>
 <h2>${g.title}</h2><p class="hint"><strong>准备</strong>　${g.input}</p>
 <ol class="walk">${g.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
 <div class="notice bad"><strong>容易出错的地方</strong><p>${g.fail}</p></div>
 <div class="notice good"><strong>怎样验收</strong><p>${g.check}</p></div>
 <div class="split margin"><h3>可复用提示词</h3>${btn('复制','gCopy','tiny','copy')}</div>
 <pre>${esc(g.prompt)}</pre><p class="fine">只使用获准的工具和资料，外发前再次去除私人信息、合同细节与未公开数据。</p></section></div>`+
 handoff('无需网络或账号。刷新页面会恢复初始演示数据。','home','返回作品总览');
}
actions.gSelect=v=>{guideIndex=+v;guide();if(innerWidth<810)$('.article').scrollIntoView()};
actions.gCopy=()=>copy(D.guide[guideIndex].prompt);
actions.gFile=()=>save('碗边-团队AI使用手册.md',D.manual,'text/markdown;charset=utf-8');
actions.about=()=>pop('关于这套作品',`<div class="prose"><h3>为什么做宠物食品</h3><p>面向消费品 AI 应用岗位，把包装规格、售前咨询和内容制作串在一起。碗边为虚构品牌，未使用企业内部数据，也没有模拟企业授权、实习或上线业绩。</p>
 <h3>哪些是真实运行的</h3><p>本地加载 Python 与 NumPy 训练的 32 单元隐藏层分类器。客服采用关键词分流、BM25 片段检索与核准句引用。内容工坊包含 AI 生成图片、预写稿、结构化模型输入与输出接口、风险词检查和 Canvas 排版。试点测算可重算假设值。</p>
 <h3>哪些需要另行验证</h3><p>分类评测使用合成语料。客服用例为规则开发回归集。内容检查无法替代产品与发布审核。业务工时与成本全部为假设，不能视为实际收益。</p>
 <h3>制作与数据</h3><p>Codex 协作编写、测试代码和准备样例。Codex 内置图像生成工具制作 5 幅概念视觉。网页在本机执行，不写入服务器，不包含在线模型密钥。复制、下载和向对话模型提交提示词由使用者操作。</p></div>`);
