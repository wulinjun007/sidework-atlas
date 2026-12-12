"""Compose the public atlas from source-derived directions and verified research."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RESEARCH = ROOT / 'research'

def read(name):
    return json.loads((RESEARCH / name).read_text())

def benchmark_groups(value):
    if isinstance(value, list):
        return value
    for key in ('queries', 'benchmarks', 'groups', 'searches'):
        if isinstance(value.get(key), list):
            return value[key]
    return [value]

def main():
    baseline = read('baseline.json')
    assessments = read('assessments.json')
    if isinstance(assessments, dict):
        assessments = assessments.get('directions', assessments.get('assessments', []))
    a, b = read('segment-a.json'), read('segment-b.json')
    supplements = {d['id']: d for part in (a,b) for d in part['directions']}
    labels = {d['id']:d for d in assessments}
    directions = []
    for original in sorted(baseline, key=lambda d:d['id']):
        key = original['id']
        assert key in supplements and key in labels, key
        d = {**original, **labels[key], **supplements[key]}
        if d['group'] == '内容与 IP':
            d['group'] = '内容与IP'
        directions.append(d)
    repos, resources, resource_urls, resource_aliases = {}, {}, {}, {}
    for part in (a,b):
        for r in part['repos']:
            repos.setdefault(r['key'].lower(), r)
        for r in part['resources']:
            normalized_url = r['url'].rstrip('/')
            if normalized_url in resource_urls:
                resource_aliases[r['id']] = resource_urls[normalized_url]
                continue
            if r['id'] in resources:
                assert resources[r['id']]['url'] == r['url'], r['id']
            resources[r['id']] = r
            resource_urls[normalized_url] = r['id']
    for direction in directions:
        direction['resourceKeys'] = list(dict.fromkeys(resource_aliases.get(k,k) for k in direction['resourceKeys']))
    benchmarks=[]
    for name in ('benchmark-design.json','benchmark-a.json','benchmark-b.json'):
        for group in benchmark_groups(read(name)):
            entries = group.get('repos', group.get('repositories', group.get('items', group.get('results', []))))
            if not isinstance(entries,list):
                raise ValueError(f'Unexpected benchmark shape: {name}')
            normalized=[]
            for i,r in enumerate(entries):
                key=r.get('key',r.get('full_name',r.get('repo',r.get('name',''))))
                normalized.append({**r,'key':key,'url':r.get('url',r.get('html_url','https://github.com/'+key)), 'stars':r.get('stars',r.get('stargazers_count'))})
            benchmarks.append({**group,'repos':normalized,'query':group.get('query',group.get('q','')),'date':group.get('date',group.get('checkedAt','2026-12-13')),'url':group.get('url',group.get('search_url',group.get('searchUrl','#')))})
    result = {'meta':{'name':'副业进化','checkedAt':'2026-12-13','version':'1.0.0','repository':'https://github.com/wulinjun007/sidework-atlas/tree/main/evolution','sourceBasis':'49个原方向合并为24个比较方向；私人档案与原始对话不公开','assessment':'条件性定性研究；非收入或成功率预测'},'directions':directions,'repos':list(repos.values()),'resources':list(resources.values()),'benchmarks':benchmarks}
    public=ROOT/'atlas.json'
    public.write_text(json.dumps(result,ensure_ascii=False,indent=2))
    (ROOT/'data.js').write_text('window.ATLAS = '+json.dumps(result,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n')
    print(json.dumps({'directions':len(directions),'repos':len(repos),'resources':len(resources),'benchmarkGroups':len(benchmarks)},ensure_ascii=False))

if __name__ == '__main__':
    main()
