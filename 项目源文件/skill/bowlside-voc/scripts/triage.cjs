#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const E = require('./engine.js');
const model = require('../assets/weights.json');
const predict = E.mlp(model);
const example = path.join(__dirname, '../assets/example.txt');
const isSample = process.argv[2] === '--demo';
const rowId = r => 'R'+String(r.id).padStart(2,'0');
const ids = list => list.length ? list.map(rowId).join('、') : '无';

// 在看过错例后设计的独立人工抽查规则。不修改原模型的标签和分数。
function mismatch(r){
  if(r.risk) return '';
  const s=E.clean(r.text).replace(/\s/g,'');
  if(/漏寄|少寄|漏发|发错|错发|少发|寄错|少送|补发|少了.{0,4}(袋|份|件)|少装|漏装|漏送|退款|换货/.test(s)
    && r.label!=='售后服务') return '售后线索与预测不一致';
  if(/单价|合算|划算|性价比|按斤算|每斤|每公斤多少钱/.test(s)
    && r.label!=='价格活动') return '价格线索与预测不一致';
  return '';
}
function read(file){
  if(!/\.(txt|csv|tsv)$/i.test(file)) throw Error('仅支持 UTF-8 的 TXT、CSV、TSV 文件。');
  const st=fs.statSync(file);
  if(!st.isFile() || st.size>1048576) throw Error('请输入不超过 1 MiB 的普通文件。');
  const data=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(file));
  if(data.includes('\0')) throw Error('发现空字节，请先转为 UTF-8 文本。');
  const lines=/\.txt$/i.test(file) ? data.split(/\r\n?|\n/) : E.parseCsv(data);
  const entries=lines.map((s,i)=>({text:s.trim(),n:i+1})).filter(v=>v.text);
  if(!entries.length || entries.length>500) throw Error('每次处理 1 至 500 条非空评论。');
  if(entries.some(v=>v.text.length>500)) throw Error('单条留言上限为 500 个字符，请拆分长文本。');
  return entries;
}
function main(){
  const [input,out,...extra]=process.argv.slice(2);
  if(!input||!out||extra.length) throw Error('用法 node triage.cjs 文件路径或--demo 新目录路径');
  if(fs.existsSync(out)) throw Error('目标已存在。请指定新的目录，避免覆盖已有复核记录。');
  const entries=read(isSample?example:input);
  const {rows,duplicates,redacted}=E.analyse(entries.map(a=>a.text),predict);
  const src=new Map();
  for(const {text,n} of entries){
    const clean=E.redact(text);
    const key=E.norm(clean)||clean;
    if(!src.has(key)) src.set(key,[]);
    src.get(key).push(n);
  }
  const info=E.insight(rows);
  const extraCheck=rows.filter(r=>mismatch(r) && !E.pending(r));
  const review=rows.filter(r=>!r.risk && (E.pending(r)||mismatch(r)));
  const reviewAll=info.risk.length+review.length;
  const remaining=info.total-reviewAll;
  const head=['编号','源记录序号','处理建议','复核原因','模型首选','首选分数','统计主题','小袋线索','评论'];
  const csv=E.csv([head,...rows.map(r=>{
    const reason=[r.risk?.name,!r.model.valid?'短句或低覆盖':r.model.review?'低分':'',mismatch(r)].filter(Boolean);
    return [rowId(r),src.get(E.norm(r.text)||r.text).join('、'),
      r.risk?'转交'+r.risk.owner:reason.length?'人工复核':'常规抽检',reason.join(' / '),
      r.model.label,(r.model.score*100).toFixed(1),r.risk?'排除':r.label,
      r.risk?'排除':r.trial?'是':'否',r.text];
  })]);
  const md=[
    '# 宠食评论复核简报',
    isSample?'内置模拟留言 · 仅作演示':'本地导入 · 来源、授权及脱敏情况由使用人核对',
    '本批读取 '+entries.length+' 条非空记录，合并 '+duplicates+' 条重复，保留 '+info.total+' 条。保留项中 '+redacted+' 条触发自动遮盖。',
    '## 今天先看哪些留言',
    '1. 优先转交 '+info.risk.length+' 条。'+(info.risk.map(r=>rowId(r)+'（'+r.risk.name+'，交'+r.risk.owner+'）').join('、')||'没有命中风险规则。'),
    '2. 另有 '+review.length+' 条需人工复核。编号为 '+ids(review)+'。',
    '3. 余下 '+remaining+' 条安排常规抽检，优先看分数高却同时出现多个诉求的原句。',
    '基础复核队列共有 '+info.review+' 条，包含优先转交项。批量工具另加 '+extraCheck.length+' 条高分冲突抽查（'+ids(extraCheck)+'），两者合计 '+reviewAll+' 条。新增规则来自已知错例，未作独立验证。',
    '## 去掉优先转交项后',
    '共 '+info.safe+' 条。'+(info.groups.map(([k,n])=>k+' '+n+' 条').join('、')||'没有可统计的普通留言。'),
    '小份试吃意向规则命中 '+info.scoped.length+' 条（'+ids(info.scoped)+'）。该线索可跨主题，不能与主题计数相加。',
    info.scoped.length?'请回读命中原句，排除补发、否定或询价。确认后可对照测试规格展示顺序，并记录每千次商品页访问中的规格咨询次数和错选规格退换次数。':'本批没有匹配到小份试吃线索。请抽查同义表达和否定句，再决定是否调整规则。',
    '## 使用边界',
    '合并前先遮盖常见邮箱、手机和长编号。按清洗后正文合并，可能合并不同用户。源记录序号从数据区第 1 条起算，包含空行，不含已识别的表头。原句只写入复核明细。',
    '模型仅在合成短句上训练。分数不等于正确概率，未触发规则也可能存在风险。需按原文逐条核验，不从评论条数推断销量、人数、因果或效果。'
  ].join('\n\n')+'\n';
  fs.mkdirSync(out,{mode:0o700});
  for(const [name,s] of [['复核摘要.md',md],['复核明细.csv',csv]]){
    fs.writeFileSync(path.join(out,name),s,{flag:'wx',mode:0o600});
  }
  console.log(JSON.stringify({input:entries.length,unique:info.total,duplicates,redacted,
    handoff:info.risk.length,base:info.review,additional:extraCheck.length,review:reviewAll,
    regular:remaining,trial:info.scoped.length,topics:info.groups}));
}
try{main()}catch(e){
  console.error('未完成。'+(e.code==='ERR_ENCODING_INVALID_ENCODED_DATA'?'请输入 UTF-8 编码。':e.code?'请检查文件路径及写入权限（'+e.code+'）。':e.message));
  process.exitCode=1;
}
