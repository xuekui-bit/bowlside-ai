// 将原始 PNG 无裁切转为 WebP，减少单文件演示体积。需要 Node.js 和 sharp。
const fs=require('fs'), path=require('path'),sharp=require('sharp');
const dir=path.join(__dirname,'..','assets');
fs.mkdirSync(path.join(dir,'web'),{recursive:true});
(async()=>{
 for(const id of ['scene','hero','phone','review','pack']){
   const src=path.join(dir,id+'.png');
   await sharp(src).webp({quality:90,effort:5}).toFile(path.join(dir,'web',id+'.webp'));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
