/* node tests/unit.cjs — Node 18+，无依赖 */
const assert = require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const E=require('../src/engine.js'), B=require('../src/business.js');
const kb=require('../data/knowledge.json'), truth=require('../data/qa_checks.json');
const metrics=require('../model/metrics.json');
const get=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8').trim().replace(/^\uFEFF/,'');
const classify=E.mlp(require('../model/weights.json'));
const lines=get('data/demo.txt').split(/\r?\n/);
const tests=get('model/test_predictions.csv').split(/\r?\n/).slice(1).map(s=>s.split(','));
const train=get('data/train.csv').split(/\r?\n/).slice(1).map(s=>s.split(',')[2]);
let checks=0;
const eq=(a,b,t)=>{checks++;assert.deepEqual(a,b,t)};
const ok=(a,t)=>{checks++;assert.ok(a,t)};
const close=(a,b,t)=>{checks++;assert.ok(Math.abs(a-b)<1e-6,t)};
const sum=[...lines,...tests.map(t=>t[1]),...train];
eq(new Set(sum.map(E.norm)).size,sum.length,'训练、测试、演示三组不能有标准化后完全重复的正文');
let miss=0,rev=0;
for(const [id,text,target,label,p,review] of tests){
 const result=classify(text);
 eq(result.label,label,id);
 close(result.score,+p,id);
 eq(result.review,!!+review,id);
 if(target!==result.label)miss++;
 rev+=+result.review;
}
eq(tests.length-miss,metrics.model.correct);
eq(tests.length-rev,metrics.accepted);
const batch=E.analyse(lines,classify),info=E.insight(batch.rows);
eq(info.total,48);eq(info.risk.map(r=>r.id),[4,18,25]);eq(info.scoped.map(r=>r.id),[1,5,9,14,20,26,32,38]);
eq(info.review,7);eq(info.safe,45);eq(info.groups.reduce((a,b)=>a+b[1],0),info.safe);
eq(E.trial('不想要小袋装，想要一大包'),false);
eq(E.trial('赠品漏发了试吃装，能补吗？'),false);
eq(E.trial('能先试一小袋吗？'),true);
eq(E.trial('小袋太贵我不要，想买大包装'),false);
eq(E.guard('吐槽一下包装不好撕'),null);
eq(E.guard('肚子不舒服，能补发吗').key,'health');
eq(E.analyse(['','试吃装！','试吃装','电话 13800138000'],classify).duplicates,1);
eq(E.redact('订单号 1234567890123456、13800138000、abc@a.cn'),'订单号 [编号]、[电话]、[邮箱]');
eq(E.parseCsv('\uFEFFid,text,x\r\n1,"好吃,\\好吃",1\r\n2,"她说""好""\n两次",2'),['好吃,\\好吃','她说"好"\n两次']);
eq(E.parseCsv('评论\n很好\n真好\n'),['很好','真好']);
eq(E.parseCsv('id\t评论内容\n37\t三只猫'),['三只猫']);
ok(E.csv([[' =SUM(A1:A2)','-1','经常买']]).includes("' =SUM"));
assert.throws(()=>E.parseCsv('name,id\nname,id'));
assert.throws(()=>E.parseCsv('text\n"hello'));
const run=E.retriever(kb);
const checkAsk=(q,key)=>{
 const r=E.route(q,run);
 eq(r.key.split('+').sort().join('+'),key,q);
 if(r.kind==='draft')eq(r.reply,r.cards.map(c=>c.answer).join('\n\n'),q);
 else eq(r.cards.length,0);
 if(r.kind==='handoff')eq(r.ranks.length,0);
};
for(const t of truth)checkAsk(t.text,t.expect);
for(const c of kb)checkAsk(c.example,c.id);
for(const [q,k] of Object.entries({
 '单猫家庭，有小包装吗？':'K01','口味有哪些':'K01','可以退一袋吗':'K05','小袋的配料表在哪里':'K03',
 '有没有小点的包装':'K01','试吃装有多重，有没有封口条':'K01+K02','小袋有没有副作用':'health',
 '我只想查订单，猫咪吃了还拉肚子':'health','试吃装买二送一吗':'clarify','试吃装多重，现在多少钱':'clarify',
 '袋子破了、想找客服':'quality','猫咪吃了之后拒食':'health','试吃装原料里有没有小麦':'clarify',
 '我可以自己制定配方让门店代工吗':'clarify','猫怎么不看我':'clarify'
})){
 checkAsk(q,k);
}
let cleanDrafts=0;
for(let c=0;c<3;c++)for(let a=0;a<3;a++)for(let v=0;v<2;v++){
 const d=B.brief(c,a,v);eq(B.audit(d),[],d.title);eq(B.parseDraft(JSON.stringify(d)),d);cleanDrafts++;
}
for(const s of ['保证爱吃，三天改善软便。','100%有效','全网销量第一名','含肉量 98%','仅售 9.9 元','库存有限','全价成猫粮','买一送一','营养更丰富','小袋 1.5 kg','大袋带有封口','试吃装 300 g','打折包邮','无添加','送小样','客服微信','0添加','猫咪不掉毛','鸡肉味治疗肠胃'])ok(B.audit({poster:'小袋',title:'试吃',body:s}).length>0,s);
assert.throws(()=>B.parseDraft('[]'));assert.throws(()=>B.parseDraft('null'));
assert.throws(()=>B.parseDraft('{"poster":"猫","body":"文字","title":4}'));
const m=B.estimate(B.plans[1]);
close(m.h,39.25);close(m.net,1855);close(m.old,123);close(m.payback,2400/1855);
eq(B.estimate(B.plans[0]).payback,null);
eq(B.estimate({rows:[[10,1,2,60]],rate:50,cost:5,setup:0}).payback,null);
eq(B.estimate({rows:[[10,1,2,0]],rate:50,cost:0,setup:0}).minRate,null);
console.log(JSON.stringify({checks,agreementPythonJS:tests.length,qaRegression:truth.length,editableDrafts:cleanDrafts,demonstration:info.total,risks:info.risk.length,opportunity:info.scoped.length,monthlyHours:m.h,status:'PASS'}));
