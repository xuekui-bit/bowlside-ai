"""用小规模合成中文语料训练六分类 MLP，并导出可离线运行的权重。
仅需 NumPy。运行 python model/train.py，目录基于脚本自身位置。
"""
from __future__ import annotations
import csv
import json
import math
import os
import re
from collections import Counter
from pathlib import Path
for var in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS"):
    os.environ[var] = "1"
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MODEL = ROOT / "model"
LABELS = ["规格包装", "适口反馈", "物流配送", "价格活动", "配料信息", "售后服务"]
# 人工词表只用于对照。无命中及平分时取顺序靠前的类。
KEYS = [
    "包装 袋 封口 规格 试吃 克 大包 小包 净重 分装 容量 拉链",
    "吃 闻 挑食 喜欢 味道 香 口味 口感 适口 光盘 挑嘴",
    "快递 发货 收到 到货 物流 运单 配送 送货 签收 包裹 纸箱 驿站",
    "贵 便宜 券 价格 活动 折扣 送 多少 满减 秒杀 划算 优惠 会员 赠品",
    "成分 原料 肉 配方 蛋白 营养 配料 检测 添加 脂肪 含量 比例",
    "退 换货 客服 售后 发票 联系 回复 人工 补发 漏发 少发 赔偿",
]
DIM = 32
SEED = 207
EPOCHS = 64

def read(part):
    with (DATA / f"{part}.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    return rows, [r["text"] for r in rows], np.array([LABELS.index(r["label"]) for r in rows])

def normalize(s):
    return re.sub("[^0-9a-z一-鿿]", "", s.lower())

def grams(s):
    s = normalize(s)
    return Counter(s[i:i+n] for n in (1, 2, 3) for i in range(len(s)-n+1))

def vocabulary(lines):
    df = Counter()
    for s in lines:
        df.update(grams(s).keys())
    # 保留单字，长片段至少出现两次，减少对孤立句子的记忆。
    vocab = sorted(k for k,v in df.items() if len(k)==1 or v>=2)
    factors = np.array([ [0,.72,1.35,1.6][len(k)] *
        math.sqrt(1 + math.log((1+len(lines)) / (1+df[k]))) for k in vocab ])
    return vocab, factors

def encode(lines, vocab, factors):
    ids = {s:i for i,s in enumerate(vocab)}
    x = np.zeros((len(lines),len(vocab)))
    cov = []
    for i,s in enumerate(lines):
        clean = normalize(s)
        cov.append(sum(t in ids for t in clean) / max(1, len(clean)))
        for k,n in grams(s).items():
            if k in ids:
                j = ids[k]
                x[i,j] = (1+math.log(n)) * factors[j]
    return x / np.maximum(np.linalg.norm(x, axis=1, keepdims=True), 1e-9), np.array(cov)

def softmax(z):
    e = np.exp(z-z.max(axis=1,keepdims=True))
    return e/e.sum(axis=1,keepdims=True)

def fit(lines, y):
    rng = np.random.default_rng(SEED)
    vocab, fac = vocabulary(lines)
    x, _ = encode(lines, vocab, fac)
    n, d = x.shape
    c = len(LABELS)
    target = np.eye(c)[y]*.97 + .03/c
    W = rng.normal(0, .08, (d,DIM))
    b = np.zeros(DIM)
    V = rng.normal(0, .16, (DIM,c))
    a = np.zeros(c)
    params = (W,b,V,a)
    m, v = [np.zeros_like(p) for p in params], [np.zeros_like(p) for p in params]
    for step in range(1,EPOCHS+1):
        # 输入特征随机屏蔽，训练阶段使用。
        xd = x*(rng.random(x.shape)>.14)/.86
        h = np.tanh(xd@W+b)
        o = softmax(h@V+a)
        delta = (o-target)/n
        dh = (delta@V.T) * (1-h*h)
        grads = (xd.T@dh + .00008*W, dh.sum(0), h.T@delta + .00008*V, delta.sum(0))
        for j,(p,g) in enumerate(zip(params,grads)):
            m[j] = .9*m[j]+.1*g
            v[j] = .999*v[j]+.001*g*g
            p -= .027*(m[j]/(1-.9**step))/(np.sqrt(v[j]/(1-.999**step))+1e-8)
    # 在与网页相同的舍入后权重上计分。
    rounded = lambda arr: arr.round(6).tolist()
    return dict(labels=LABELS, vocab=vocab, factors=rounded(fac), W=rounded(W), b=rounded(b),
                V=rounded(V), a=rounded(a), min_chars=3, min_coverage=.55)

def predict(lines, model):
    x, cov = encode(lines, model['vocab'], model['factors'])
    h = np.tanh(x@np.array(model['W'])+model['b'])
    prob = softmax(h@np.array(model['V'])+model['a'])
    valid = (cov>=model["min_coverage"]) & np.array([len(normalize(t))>=model["min_chars"] for t in lines])
    return prob.argmax(axis=1), prob.max(axis=1), valid

def summary(y,pred):
    cm = np.zeros((len(LABELS),len(LABELS)),int)
    np.add.at(cm, (y,pred),1)
    f1 = 2*np.diag(cm)/np.maximum(1,cm.sum(axis=1)+cm.sum(axis=0))
    return dict(total=len(y), correct=int((pred==y).sum()), accuracy=float(np.mean(pred==y)),
                macro_f1=float(f1.mean()), f1=f1.tolist(), confusion=cm.tolist())

def calibrate(lines, y):
    # 仅用训练数据分层四折预测选复核阈值。按覆盖量从高往低尝试。
    fold = np.zeros(len(y),int)
    rng = np.random.default_rng(SEED)
    for i in range(len(LABELS)):
        ids = rng.permutation(np.where(y==i)[0])
        fold[ids] = np.arange(len(ids))%4
    scores = np.zeros(len(y))
    matches = np.zeros(len(y),bool)
    for i in range(4):
        tr = [s for j,s in enumerate(lines) if fold[j]!=i]
        va = [s for j,s in enumerate(lines) if fold[j]==i]
        model = fit(tr, y[fold!=i])
        pred,conf,ok = predict(va,model)
        scores[fold==i] = conf*ok
        matches[fold==i] = pred==y[fold==i]
    table = []
    for k in range(45,96,5):
        mask = scores >= k/100
        table.append(dict(threshold=k/100, accepted=int(mask.sum()), correct=int(matches[mask].sum()),
                          precision=float(matches[mask].mean()) if mask.any() else 0.0))
    choices = [p for p in table if p['precision']>=.93 and p['accepted']>=.30*len(y)]
    return (choices[0]["threshold"] if choices else .75), table

def main():
    _, train, yt = read("train")
    test_rows, test, y = read("test")
    assert not set(map(normalize,train)).intersection(map(normalize,test))
    assert len(set(map(normalize,train+test)))==len(train+test)
    threshold, cv = calibrate(train,yt)
    model = fit(train,yt)
    model["threshold"] = threshold
    pred,score,ok = predict(test,model)
    accept = ok & (score>=threshold)
    baseline = np.argmax([[sum(k in s for k in row.split()) for row in KEYS] for s in test], axis=1)
    report = dict(train_size=len(yt), test_size=len(y), seed=SEED, epochs=EPOCHS, hidden=DIM,
                  vocabulary=len(model["vocab"]), labels=LABELS, threshold=threshold,
                  oof=cv, model=summary(y,pred), keyword=summary(y,baseline),
                  accepted=int(accept.sum()), accepted_correct=int((pred[accept]==y[accept]).sum()))
    with (MODEL/"test_predictions.csv").open("w",encoding="utf-8-sig",newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["id","text","truth","prediction","score","review","baseline"])
        for i,r in enumerate(test_rows):
            writer.writerow([r['id'],r['text'],r['label'],LABELS[pred[i]],round(float(score[i]),6),
                             int(not accept[i]),LABELS[baseline[i]]])
    for name,obj in [("weights",model),("metrics",report)]:
        (MODEL/f"{name}.json").write_text(json.dumps(obj, ensure_ascii=False,
             separators=(',',':') if name=="weights" else None, indent=2 if name=="metrics" else None),encoding="utf8")
    print(json.dumps({k:report[k] for k in ("threshold","vocabulary","accepted","accepted_correct","model","keyword")},indent=1))

if __name__ == "__main__":
    main()
