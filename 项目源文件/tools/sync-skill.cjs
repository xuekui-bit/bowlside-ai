// 在源模型、推理代码或演示集改变后，刷新独立技能目录。无第三方依赖。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const dest = path.join(root, 'skill', 'bowlside-voc');
for(const [src, target] of [
  ['model/weights.json', 'assets/weights.json'],
  ['src/engine.js', 'scripts/engine.js'],
  ['data/demo.txt', 'assets/example.txt']
]) {
  const out = path.join(dest, target);
  fs.mkdirSync(path.dirname(out), {recursive:true});
  fs.copyFileSync(path.join(root,src),out);
}
console.log('已同步模型、推理代码和示例。');
