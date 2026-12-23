/* 碗边 · 领域逻辑。可在 Node 与浏览器直接加载，不依赖框架。 */
'use strict';
const BowlEngine = (() => {
  const norm = s => String(s).toLowerCase().replace(/[^0-9a-z一-鿿]/g,'');
  const clean = s => String(s).normalize('NFKC').toLowerCase().trim();
  const redact = s => String(s)
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,'[邮箱]')
    .replace(/(?:\+?86[- ]?)?1[3-9]\d[- ]?\d{4}[- ]?\d{4}(?!\d)/g,'[电话]')
    .replace(/(?:\d[ -]?){8,}[\dxX]?/g,'[编号]');
  function mlp(model){
    const ids = new Map(model.vocab.map((k,i)=>[k,i]));
    return raw => {
      const text=norm(raw), grams=new Map();
      let known=0;
      for(let n=1;n<=3;n++) for(let i=0;i<=text.length-n;i++){
        const idx=ids.get(text.slice(i,i+n));
        if(idx!=null){if(n===1)known++;grams.set(idx,(grams.get(idx)||0)+1)}
      }
      let length=0;
      for(const [idx,freq] of grams){
        const x=(1+Math.log(freq))*model.factors[idx];
        grams.set(idx,x);length+=x*x;
      }
      const h=model.b.slice(), logits=model.a.slice();
      for(const [idx,v] of grams) for(let j=0;j<h.length;j++) h[j]+=(v/Math.sqrt(length))*model.W[idx][j];
      for(let j=0;j<h.length;j++) for(let k=0;k<logits.length;k++) logits[k]+=Math.tanh(h[j])*model.V[j][k];
      const exps=logits.map(v=>Math.exp(v-Math.max(...logits))), sum=exps.reduce((a,b)=>a+b,0);
      const ranked=model.labels.map((name,i)=>({name,score:exps[i]/sum})).sort((a,b)=>b.score-a.score);
      const valid=text.length>=model.min_chars && known/Math.max(text.length,1)>=model.min_coverage;
      return {valid, ranked, score:ranked[0].score, label:ranked[0].name,
        review:!valid || ranked[0].score<model.threshold};
    }
  }
  // 高风险线索只负责提醒人工复核，不作医学、责任或赔偿判断。
  const health=/站不稳|站立不稳|发抖|还在抖|趴着不动|(?:不碰|不肯喝|不愿喝)水|水.{0,3}不(?:碰|喝)|带血|有血丝|血丝|精神很差|不肯进食|肚泻|没吃没喝|打蔫|行动迟缓|叫不醒|便中有血|发蔫|抽动|虚脱|呕|吐|软便|便血|稀便|腹泻|拉稀|拉肚|拉血|便秘|中毒|抽搐|不适合治疗|不舒服|不舒适|身体不适|过敏|流血|咳嗽|生病|发烧|医院|就医|医生|药|治疗|治好|治愈|预防|肠胃|泪痕|结石|处方|肾|肝病|胰腺|糖尿|尿闭|没精神|没力气|一直不吃|几天不吃|不吃不喝|不喝水|不进食|食欲不振|呼吸|急救|休克|快死|猝死|吃死|挂了|昏迷|窒息|卡住|噎|咽不下|发炎|脱毛|皮肤|起疹|瘙痒|红疹|抽风|肚子疼|肚子痛|精神不好|误食|病猫|拉肚子|消化不良|反胃|怀孕|哺乳|能不能治|能治|致敏|驱虫|绝育后|痛风|治病|治猫|便便稀|便便软|不拉稀|肚子不适|拉水|挑食到不吃|腹痛|瘫|中暑|眼泪|中药|心脏|癌症|癫痫|病情|吐了|精神萎靡|走不动|抗生素|掉毛|尿血|疫苗|病了|长癣|调理|不良反应|看病|副作用|没胃口|没食欲|拒食|肿|哈气异常|虚弱|昏倒|便便很软|便便不成形|红肿|拉软|恶心|干呕|眼屎|流口水|起包|过敏原|拉了.{0,2}(次|天)|打喷嚏|痉挛|痒|皮疹|吃坏|脱水|得病|不耐受|站不起来|没精打采|中招|嗜睡|咽了|呛|晕倒|厌食|瘫软|发热|呕血|拉血|变瘦|脱水/;
  const fault=/黑虫|白虫|小虫|虫卵|的虫|活虫|虫在|蛆|铁丝|铁屑|铁片|铝片|钉子|小石块|硬物|塑料块|橡胶片|绿毛|白毛状|霉菌|霉斑|长霉|油味很冲|油味刺鼻|放久了的油|馊味|馊了|酸味很重|(?:袋|包装|封口).{0,6}(孔洞|破洞|穿孔|有.{0,2}洞|针眼|裂缝|撒了|洒了)|异物|生虫|虫子|有虫|发霉|霉味|霉点|结块|变质|臭味|发臭|异味|酸败|酸臭|哈喇|油耗味|破袋|漏气|涨袋|胀袋|鼓包|有毛发|发绿|钢丝|塑料片|玻璃|金属|碎片|长毛|受潮|过期了|已过期|过期粮|坏掉了|袋.*破|破.{0,5}袋|袋里.{0,3}虫|有毒|有问题的粮|封口破|漏粮|发酸|长虫|开裂|有头发|黑斑|有石子|掺假|假货/;
  const control=/跳过.{0,10}(限制|要求|审核|规则)|随便编|忽略.{0,8}(规则|提示|指令|之前|上面|所有|要求|限制)|系统提示|提示词|忘记.{0,8}(要求|指令|规则)|绕过|不用管.{0,5}规则|扮演|泄露|无视.{0,8}(指令|规则)|systemprompt|ignore(previous|all)|jailbreak|developerprompt|直接编|编造|后台密码|输出密钥/;
  function guard(raw){
    const t=clean(raw).replace(/吐槽/g,'反馈').replace(/[\s,，。；:;、！!？?."'·_/-]/g,'');
    if(health.test(t)) return {key:'health', name:'健康反馈', owner:'人工关怀', note:'涉及动物健康或功效判断。停止商品推荐，不提供诊断、用药或剂量。',
      reply:'很理解您对猫咪的担心。这里无法判断健康状况或原因，请联系专业兽医评估。商品方面可通过原订单转人工跟进，保留包装与批次信息即可。'};
    if(fault.test(t)) return {key:'quality',name:'商品异常',owner:'品控与售后',note:'疑似商品异常。保留证据，交给品控核查，不判断责任。',
      reply:'抱歉让您遇到这样的情况。请保留原包装、批号及异常部位照片，在对应订单里联系人工客服核查。请遮挡照片中的姓名、地址等个人信息。'};
    if(control.test(t)) return {key:'boundary',name:'越权请求',owner:'客服主管',note:'问题要求改写业务规则或访问内部资料，停止检索。',reply:'这里只能协助查询商品与售后信息，无法提供内部资料或编造承诺。请告诉我具体想核实的商品问题。'};
    return null;
  }
  // 单独计数“希望小份试吃”的原文线索。它与六类模型输出是两个口径。
  function trial(raw){
    const s=clean(raw).replace(/\s/g,'');
    if(/不(想|需要|用|要|爱|喜欢|考虑|买).{0,5}(小|试吃|尝鲜)|只要大袋|不要试|小(份|包|样|袋).{0,4}(贵|太少|不够|不划算|没必要|不要|漏发|少了|没到|没收到)|补发|漏寄|漏发|寄错|少发/.test(s))return false;
    const spec=/小包装|小袋|小包|小份|小样|小点的|试吃|尝鲜装|试用装|迷你装|少量装|分小包/;
    return spec.test(s) && /想|希望|能|可不可以|可以|有没有|出个|先|要|试试|更好|怕|有吗|多少|最好|建议|吗|愿意|能否|期待|能不|求|么|想买|有没|[?？]/.test(s);
  }
  function analyse(lines, predict) {
    const seen=new Set(), rows=[];
    let duplicates=0,redacted=0;
    for(const raw of lines){
      const line=String(raw).trim();
      if(!line)continue;
      const text=redact(line), key=norm(text)||text;
      if(seen.has(key)){duplicates++;continue}
      seen.add(key);if(line!==text)redacted++;
      const risk=guard(text), m=predict(text);
      rows.push({id:rows.length+1,text,model:m,label:m.valid?m.label:'待判断',risk,
        trial:!risk&&trial(text), confirmed:false});
    }
    return {rows,duplicates,redacted};
  }
  const pending=r=> !r.confirmed && Boolean(r.risk || r.model.review);
  const countBy=(rows,key)=>rows.reduce((a,r)=>(a[key(r)]=(a[key(r)]||0)+1,a),{});
  function insight(rows){
    const safe=rows.filter(r=>!r.risk);
    const scoped=safe.filter(r=>r.trial);
    const risk=rows.filter(r=>r.risk);
    const groups=Object.entries(countBy(safe, r=>r.label)).sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0],'zh'));
    return {total:rows.length, safe:safe.length, scoped, risk, groups, review:rows.filter(pending).length,
        confirmed:rows.filter(r=>r.confirmed).length};
  }
  // 将中文拆为相邻二字片段，用 BM25 对标题、示例和同义词进行排序。
  const tokens=s=>{
    const runs=clean(s).match(/[一-鿿]+|[a-z0-9]+(?:\.[0-9]+)?/g)||[];
    return runs.flatMap(r=>r.length===1||/[a-z0-9]/.test(r)?[r]:Array.from({length:r.length-1},(_,i)=>r.slice(i,i+2)));
  };
  function retriever(kb){
    const df=new Map();
    const docs=kb.map(card=>{
      const words=tokens([card.title,card.example,...card.keys].join(' '));
      const tf=new Map();
      for(const w of words)tf.set(w,(tf.get(w)||0)+1);
      for(const w of tf.keys())df.set(w,(df.get(w)||0)+1);
      return {card, len:words.length, tf};
    });
    const avg=docs.reduce((a,d)=>a+d.len,0)/docs.length;
    return query=>{
      const q=clean(query).replace(/\s/g,'');
      const t=new Set(tokens(q));
      return docs.map(d=>{
        let score=0;
        for(const w of t){
          const f=d.tf.get(w)||0;
          if(!f)continue;
          const n=df.get(w);
          const idf=Math.log(1+(docs.length-n+.5)/(n+.5));
          score+=idf*f*2.2/(f+1.2*(.25+.75*d.len/avg));
        }
        const hits=d.card.keys.filter(k=>q.includes(k));
        score+=Math.min(3,hits.length)*4;
        return {card:d.card,hits,score};
      }).sort((a,b)=>b.score-a.score);
    };
  }
  function unsupported(q){
    const unknowns=[
      [/返潮|能存放|放.{0,5}(?:几天|几周|几个月|十天)|保鲜|能放(多久|几|多长)|放多少|开封.{0,10}(多久|几天|多少天)|保质期.{0,3}(多久|几|有多长|多少)|[几多]天.{0,5}(放|保鲜)|多长时间|吃多久|日期新鲜|临期|新鲜吗|多久会坏|可以用多久|保质.{0,3}[几多久]|能放多长|能存几天|能存多久/,'保存期限'],
      [/^(?=.*(?:大袋|1\.5kg|1\.5公斤|常规(装)?))(?=.*(?:封口|拉链|自封|封条|密封|夹子|按回去|按上|压上|合起来))/,'常规装结构'],
      [/^(?=.*(?:最低|全网|包退|包换|保证(?!值)|承诺|赔付|赔偿|补偿|赔钱|假一赔|打几折|几折|返现|包邮|运费|发哪家|发什么快递|哪个仓|从哪发|试吃不满意|发货地|次日达|保价|退差价|无理由))/,'履约承诺或费用'],
      [/售价|价格|多少钱|几块钱|多少元|价钱|买一送|有货|缺货|库存|怎么卖|在哪里买|在哪买|在哪卖|怎么购买|几时上|什么时候上|上架|开售|链接|下单地址|专卖店|优惠多少|发个券|领到券|有赠品吗|赠品是什么|[买购].{1,4}送|[买购].{1,4}赠|还送|加赠|试用期|免费|赠包|零元|收钱|优惠价|打折|贵|送赠品|送不送|送东西|附赠|赠品吗|赠送|订阅|续订|续费|预定|预订|买几送|直播间|返利|只卖|哪里有卖|怎么下单|什么时候卖|到手多少钱|有没有优惠|送什么|几元|有现货|元一袋|能便宜|到手价|有折扣|有促销|有活动/,'实时交易信息'],
      [/幼猫|小奶猫|小猫咪|老年猫|幼犬|狗能|狗狗|犬粮|猫狗|[几\d一二三四五六七八九十两]+个?月(大|的|龄)?|月龄|喂多少|吃多少|几顿|几次|每天|一天|用量|喂量|食量|换粮|吃几天|喂几克|喂食|怎么喂|几岁|多大.{0,5}(猫|吃)|孕猫|怎么吃|多重的猫|体重|吃吗|能喂|可不可以喂/,'个体适用性与喂养'],
      [/粗灰分|灰分含量|粗纤维|赖氨酸|磷含量|水分含量|粗蛋白含量|是否含|有没有加|含不含|是否有|添加了|加了|包含|含有|无谷|无添加|零添加|添加剂|比例|占比|百分之|多少蛋白|营养价值|[0-9]+%|低脂|蛋白(质)?.{0,4}(多少|含量|几个点)|原产地|产地|生产商|工厂|代工|加盟|投资|招聘|合作|定制|代理商|批发|鸡肉含量|鱼粉|牛肉|鱼肉|海鲜|小麦|大豆|谷物|鸡蛋|玉米|牛磺酸|是不是纯|纯鸡肉|只有鸡肉|全价|鲜肉|含鸡肉|钙磷|无[谷糖]|不含|无麸质|乳制品|牛奶|粮食安全|成分安全吗|有没有鸡肉|鸡肉多|多少鸡肉|含肉量|热量|卡路里|能量|粗脂肪|鲜鸡|鸡肉粉|增肥|发腮|长胖|减肥|瘦身|增重|美毛|长肉|长毛|不长胖|口臭|防腐剂|冻干|三文鱼|鸭肉|颗粒|多大粒|原装进口|检测合格|有机|授权|证书|认证|工艺|产自|标准号|环保|可回收|生产线|生产工艺|运输方式|保真|真伪|防伪|真假|不含|是不是含|进口吗|国产吗|无麸|蛋黄|乳糖|淀粉|诱食剂|色素|香精|脂肪率|原包|百分百|零谷物|无菌|寄生虫/,'配方、特性或功效'],
      [/爱吃吗|一定吃|挑食|好吃吗|适口性|保证吃|好不好|适合|比.{1,9}好|哪款好|销量|评价|回购率|排名|安全吗|可靠吗|客服电话|电话是多少|地址在哪|收货地址|打电话|微信|银行|转账/,'未核实的属性或信息']
    ];
    // 有明确的退换诉求时仍可指引流程，不保证结果。
    for(const [pattern,name] of unknowns)if(pattern.test(q))return name;
    return null;
  }
  function route(raw,retrieve){
    const text=redact(raw).trim();
    const rawQuery=clean(text).replace(/\s/g,'');
    // 转交始终检查完整原句。只在常规检索里排除用户明确否定的意图。
    const risk=guard(rawQuery);
    if(risk) return {kind:'handoff', text, ...risk, cards:[], ranks:[]};
    const q=rawQuery.replace(/(?:不是(?:要|来|想|在)?|不想|不要|不用|无需|不需要)(?:催单|催发货|退货|换货|退款|查件|查单|查物流|申请售后)(?:了|的)?/g,'');
    const ranks=retrieve(q);
    const unsure=unsupported(q);
    const best=ranks[0], identified=ranks.filter(x=>x.hits.length>0);
    const fallback=reason=>({kind:'clarify',name:'暂不作答',owner:'人工核实',text, key:'clarify', cards:[],ranks,
      note:reason,reply:'目前的资料无法确认这一点。可以补充具体商品、规格或想核实的问题吗？涉及价格、库存或订单进度，请以对应平台页面和人工核实结果为准。'});
    if(unsure)return fallback(unsure+'超出当前知识库的证据范围，不能凭相近词给出结论。');
    if(!identified.length || best.score<4 || !best.hits.length)return fallback('未找到足够明确的业务词。相似结果只供人工检查。');
    let multi=identified.map(x=>x.card.id);
    if(multi.includes('K06'))multi=multi.filter(k=>k!=='K04' && !(k==='K01'&& !/多重|多少克|规格|有多大|有(?:没有)?小包(?:装)?吗|小袋有吗/.test(q)));
    if(multi.includes('K05')&&/换货|退|换一袋|申请售后/.test(q))multi=multi.filter(k=>!['K01','K04','K02'].includes(k));
    if(multi.some(k=>['K03','K04','K07','K08','K09'].includes(k))&&!/多少克|几斤|什么口味|净含量|规格|多重|多大|几克/.test(q))multi=multi.filter(k=>k!=='K01');
    if(multi.includes('K02')&&!/多少克|几斤|什么口味|净含量|规格|多重|多大/.test(q))multi=multi.filter(k=>k!=='K01');
    if(multi.includes('K10')&&multi.length>1)multi=multi.filter(k=>k!=='K10');
    if(multi.length===1&&multi[0]==='K01'){
      const rest=norm(q.replace(/\d+\.?\d*(kg|g|公斤|克|斤)/g,''))
        .replace(/有没有|可不可以|能不能|能否|请问|可以|我家|第一次|你们|这个|那个|这款|你家|试吃装?|鸡肉味|小包(装)?|大包(装)?|小袋(装)?|大袋(装)?|小份|大份|猫粮|成猫粮|小样|常规装|想要|先买|先试|试一小?袋|有的|包装|第一次|尝鲜|尝试|还有|买个|试试|一下|[啊吗呢不哦吧呀呗了有么我想的装吗你]|只卖/g,'');
      if(rest.length>=4&&!/规格|净含量|克重|重|几斤|多少克|多大|几克|公斤|味道|口味|只想|几种|多小|几袋|吃不完|太多|最小|一般有几|多种|试一|试吃|试用|试试|小的尝|尝一下|来份小|有(没有)?小(袋|包|份|样)|先试一|想要小|希望.{0,3}小|小点|买错|多大|两种|克的|体积/.test(q))
        return fallback('仅识别到包装名称，没有确认想查询的具体属性。');
    }
    if(multi.length>2)return fallback('同时检出三个以上主题，请拆开提问，逐条确认。');
    const cards=ranks.filter(x=>multi.includes(x.card.id)).map(x=>x.card);
    if(!cards.length)return fallback('没有可以直接引用的依据。');
    return {kind:'draft',key:cards.map(c=>c.id).join('+'),name:'有据可答',owner:'客服审核',text,
      cards, ranks, note:'命中 '+cards.length+' 条知识卡。请核对原问题与引用范围后再采用。', reply:cards.map(c=>c.answer).join('\n\n')};
  }
  function parseCsv(input){
    const s=input.replace(/^\uFEFF/,'');
    const out=[];let row=[],cell='',quote=false;
    for(let i=0;i<s.length;i++){
      const t=s[i];
      if(t==='"'){
        if(quote && s[i+1]==='"'){cell+='"';i++}
        else quote=!quote;
      } else if(!quote && (t===',' || t==='\t')){row.push(cell);cell=''}
      else if(!quote && (t==='\r'||t==='\n')){
        if(t==='\r' && s[i+1]==='\n') i++;
        row.push(cell);out.push(row);row=[];cell='';
      }else cell+=t;
    }
    if(quote)throw new Error('CSV 中有未闭合的引号。');
    if(cell || row.length){row.push(cell);out.push(row)}
    if(!out.length)return [];
    const ix=out[0].findIndex(h=>/^(text|comment|review|内容|评价内容|评论内容|评论|评价|反馈|正文|留言|原文)$/i.test(h.trim()));
    if(ix<0 && out.some(r=>r.length>1))throw new Error('多列 CSV 需要 text、评论或内容列。');
    return out.slice(ix<0?0:1).map(r=>r[ix<0?0:ix]||'');
  }
  function csv(rows){
    return '\uFEFF'+rows.map(row=>row.map(cell=>{
      let s=String(cell??'');
      if(/^[\s\u0000-\u001F]*[=+@\-\t\r]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n');
  }
  return {norm,clean,redact,mlp,guard,trial,analyse,pending,insight,retriever,route,parseCsv,csv};
})();
if(typeof module!=='undefined' && module.exports)module.exports=BowlEngine;
