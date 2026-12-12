"""Validate the actual public research graph, not implementation mirrors."""
import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parent.parent

def main():
    d=json.loads((ROOT/'atlas.json').read_text())
    failures=[]
    def require(condition,message):
        if not condition: failures.append(message)
    directions=d['directions']
    require({x['id'] for x in directions}=={f'O{i:02}' for i in range(1,25)},'24方向ID不完整')
    require(len(directions)==24,'方向数量不为24')
    repos={x['key'].lower():x for x in d['repos']}
    resources={x['id']:x for x in d['resources']}
    require(len(repos)==len(d['repos']),'仓库未去重')
    require(len(resources)==len(d['resources']),'参考ID不唯一')
    for x in directions:
        for key in ['name','group','growth','fit','buyer_offer','scaling','gate','firstExperiment','successSignal','risk','decisionRule']:
            require(isinstance(x.get(key),str) and len(x[key].strip())>0,f'{x["id"]} {key} 缺失')
        require(len(x.get('skills',[]))>=4,f'{x["id"]} 能力少于4项')
        require(len(x.get('skillPath',[]))==3,f'{x["id"]} 能力路线不是3步')
        require(len(set(x.get('repoKeys',[])))>=2,f'{x["id"]} 项目少于2个')
        require(len(set(x.get('resourceKeys',[])))>=2,f'{x["id"]} 参考少于2份')
        for key in x.get('repoKeys',[]): require(key.lower() in repos,f'{x["id"]} 悬空项目 {key}')
        for key in x.get('resourceKeys',[]): require(key in resources,f'{x["id"]} 悬空参考 {key}')
    for x in d['repos']+d['resources']:
        require(urlparse(x.get('url','')).scheme=='https',f'非法资源URL: {x.get("url")}')
        require(x.get('checkedAt')=='2026-12-13',f'缺核验日期: {x.get("key",x.get("id"))}')
        require(isinstance(x.get('verified'),bool),f'缺核验状态: {x.get("key",x.get("id"))}')
    for b in d['benchmarks']:
        require(len(b.get('repos',[]))==20,f'榜单不是20项: {b.get("query")}')
        require(bool(b.get('query')) and b.get('date')=='2026-12-13', '榜单查询/日期缺失')
        require(b.get('url','').startswith('https://github.com/search?'),'榜单原入口缺失')
        stars=[r.get('stars',0) for r in b.get('repos',[])]
        require(stars==sorted(stars,reverse=True),f'榜单非Star降序 {b.get("query")}')
    script=(ROOT/'data.js').read_text()
    require(json.loads(script.removeprefix('window.ATLAS = ').rstrip(';\n'))==d,'atlas.json与data.js不一致')
    private_patterns=[r'/Users/',r'file://',r'localhost:',r'127\.0\.0\.1:',r'gh[pousr]_[A-Za-z0-9]{20,}',r'github_pat_[A-Za-z0-9_]+',r'-----BEGIN .*PRIVATE KEY',r'icnufcehobip',r'source_evidence',r'node_token']
    for name in ['atlas.json','data.js','index.html','app.js','styles.css']:
        raw=(ROOT/name).read_text()
        for pattern in private_patterns:
            require(not re.search(pattern,raw),f'{name} 命中隐私检查 {pattern}')
    summary={'directions':len(directions),'repos':len(repos),'resources':len(resources),'directionRepoLinks':sum(len(x['repoKeys']) for x in directions),'directionResourceLinks':sum(len(x['resourceKeys']) for x in directions),'benchmarkGroups':len(d['benchmarks']),'verifiedRepos':sum(x.get('verified') is True for x in d['repos']),'verifiedResources':sum(x.get('verified') is True for x in d['resources']),'failures':failures}
    (ROOT/'qa/data-verification.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print(json.dumps(summary,ensure_ascii=False,indent=2))
    raise SystemExit(1 if failures else 0)

if __name__=='__main__':main()
