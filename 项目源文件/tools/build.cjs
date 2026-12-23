// node tools/build.cjs [输出目录]  普通构建只用 Node.js 内置模块。
// 更换 PNG 资产后，可运行 node tools/assets.cjs 更新供嵌入的压缩图片。
const fs=require('fs'), path=require('path');
const root=path.join(__dirname,'..');
const out=path.resolve(process.argv[2]||path.join(root,'dist'));
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
const json=p=>JSON.parse(read(p));
const write=(p,s)=>{const f=path.join(out,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const E=require('../src/engine.js'),B=require('../src/business.js');
const guide=json('data/guide.json'), product=json('data/product.json'), kb=json('data/knowledge.json');
const manual=['# 碗边 · 团队 AI 使用手册','适用于虚构宠食品牌碗边的内部演练。每个项目均可从离线首页打开。不要向未获授权的工具提供真实订单、聊天记录或内部文件。','**通用要求**　先确认资料范围，再明确人工负责人。记录版本、输入、时间和复核结果。遇到健康风险、质量异常或敏感信息，停止自动处理并按内部流程转交。','',
  ...guide.flatMap((g,i)=>['## '+(i+1)+'　'+g.title,'适用角色为'+g.team+'。从「'+g.dest+'」开始。', '**先准备**　'+g.input,
   g.steps.map((s,j)=>(j+1)+'. '+s).join('\n'),'**常见错误**　'+g.fail,'**验收方式**　'+g.check,'### 可复用提示词','\x60\x60\x60text\n'+g.prompt+'\n\x60\x60\x60']),
  '## 附录　产品资料 v'+product.rev,...product.facts.map(x=>'- '+x.id+'　'+x.text),product.unknown,
  '建议每次修改后复跑知识库回归集，记录误答与证据。对团队开放前请由产品、客服及品牌负责人逐条核准。'].join('\n\n');
const images={};
for(const id of ['hero','pack','scene','review','phone']){
  images[id]='data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets','web',id+'.webp')).toString('base64');
}
const tests=read('data/test.csv').trim().split(/\r?\n/).slice(1).map(s=>{const [id,truth,...t]=s.split(',');return {id,truth,text:t.join(',')}});
const data={images,product,kb,qa:json('data/qa_checks.json'),guide,manual,
  byline:json('data/profile.json').byline, reviews:read('data/demo.txt').trim().split(/\r?\n/),
  tests,model:json('model/weights.json'),metrics:json('model/metrics.json')};
const scripts=['engine','business','app','voice','desk','studio','pilot','guide'].map(k=>read('src/'+k+'.js')).join('\n;\n')+'\nroute();\n';
const style=['base','modules','responsive'].map(k=>read('src/'+k+'.css')).join('\n');
const payload='const BOWL_DATA='+JSON.stringify(data).replace(/</g,'\\u003c')+';';
const html=read('src/page.html').replace('/*STYLE*/',()=>style).replace('/*DATA*/',()=>payload).replace('/*SCRIPTS*/',()=>scripts);
const name='02-碗边-AI应用互动作品集.html';
write(name,html);
write('配套样稿/团队AI使用手册.md',manual);
write('配套样稿/模拟留言-48条.csv',E.csv([['编号','评论'],...data.reviews.map((t,i)=>[i+1,t])]));
const samples=['# 碗边 · 创意样稿','虚构商品，AI 辅助撰写，未发布。每个渠道提供三个选题和 A / B 两种表达，建议一次只更换一个变量。',...product.facts.map(f=>f.id+'　'+f.text),product.unknown];
for(let ch=0;ch<3;ch++)for(let i=0;i<3;i++)for(let v=0;v<2;v++){
  const d=B.brief(ch,i,v); samples.push('## '+B.channels[ch]+' · '+B.angles[i]+' '+(v?'B':'A'),'海报标题　'+d.poster,'**'+d.title+'**',d.body.replace(/\n/g,'  \n').replace(/(^|\n)#/g,'$1\\#'));
}
write('配套样稿/18组渠道文案与分镜.md',samples.join('\n\n'));
write('配套样稿/产品资料与客服知识卡.md',['# 碗边 · 产品与服务资料 v'+product.rev,product.source,...product.facts.map(f=>f.id+'　'+f.text),product.unknown,
  ...kb.flatMap(c=>['## '+c.id+'　'+c.title,c.owner+'　/　'+(c.refs.join(' · ')||'模拟服务流程'),'**示例**　'+c.example,'**草稿**　'+c.answer,'**边界**　'+c.limit])].join('\n\n'));
console.log(name,'size',Buffer.byteLength(html),'output',out);
