// 运行补充回归检查。第一次运行的留档见 data/service_first_run.json。
const assert=require('node:assert/strict'),fs=require('node:fs');
const E=require('../src/engine.js'),search=E.retriever(require('../data/knowledge.json'));
const examples=require('../data/service_probes.json'),old=require('../data/service_first_run.json');
let a=0,b=0;
const table=[['编号','模拟问题','预期路由','首次实际','修正后实际','首次是否符合','复测是否符合']];
for(const {id,text,expect} of examples){
  const res=E.route(text,search), got=res.key.split('+').sort().join('+');
  a+=+(old[id]===expect);b+=+(got===expect);
  table.push([id,text,expect,old[id],got,old[id]===expect?'是':'否',got===expect?'是':'否']);
  if(res.kind==='handoff')assert.equal(res.cards.length+res.ranks.length,0);
}
console.log({total:examples.length,first:a,now:b});
if(process.argv[2])fs.writeFileSync(process.argv[2],E.csv(table));
assert.equal(a,17);assert.equal(b,36);
