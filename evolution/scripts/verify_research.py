"""Refresh public repository facts and check original reference pages.

Uses gh's existing authenticated transport without reading credentials.
Does not install or execute any referenced repository.
"""
import concurrent.futures
import html
import json
import re
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
RESEARCH=ROOT/'research'
DATE='2026-12-13'

def gh(path):
    p=subprocess.run(['gh','api',path],capture_output=True,text=True,timeout=35)
    if p.returncode:
        raise ValueError(p.stderr.strip()[:200])
    return json.loads(p.stdout)

def repo_check(key):
    try:
        meta=gh('repos/'+key)
        readme=gh('repos/'+meta['full_name']+'/readme')
        assert readme.get('size',0)>0
        spdx=(meta.get('license') or {}).get('spdx_id')
        return key,{'key':meta['full_name'],'url':meta['html_url'],'stars':meta['stargazers_count'],'license':spdx if spdx and spdx!='NOASSERTION' else '自定义或未识别许可证，采用前查原文','licenseVerified':bool(spdx and spdx!='NOASSERTION'),'checkedAt':DATE,'verified':True,'updatedAt':meta['pushed_at'],'archived':meta['archived'],'readmeUrl':readme.get('html_url'),'metadataDescription':meta.get('description'),'verificationNote':'已读取当日仓库元数据和非空README；未安装或运行项目'}
    except Exception as e:
        return key,{'verified':False,'checkedAt':DATE,'verificationNote':str(e)[:220]}

def reference_check(url):
    try:
        request=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; SidepathResearch/1.0)','Accept':'text/html,application/xhtml+xml,application/json,text/plain;q=0.8'})
        with urllib.request.urlopen(request,timeout=16) as response:
            body=response.read(1100000).decode('utf-8',errors='replace')
            title=re.search(r'<title[^>]*>(.*?)</title>',body,re.I|re.S)
            text=re.sub(r'<(?:script|style)\b[^>]*>.*?</(?:script|style)>',' ',body,flags=re.I|re.S)
            text=html.unescape(re.sub('<[^>]+>',' ',text))
            text=re.sub(r'\s+',' ',text).strip()
            blocked=bool(re.search(r'^(Just a moment|Access Denied|Attention Required|403 Forbidden)',html.unescape(title.group(1)).strip() if title else text[:80],re.I))
            return url,{'status':response.status,'finalUrl':response.url,'pageTitle':html.unescape(title.group(1)).strip() if title else '', 'excerpt':text[:1200],'verified':response.status==200 and not blocked and len(text)>100,'checkedAt':DATE}
    except Exception as e:
        return url,{'verified':False,'checkedAt':DATE,'error':str(e)[:220]}

def main():
    names=['segment-a.json','segment-b.json']
    parts=[json.loads((RESEARCH/name).read_text()) for name in names]
    repo_keys=list(dict.fromkeys(r['key'] for p in parts for r in p['repos']))
    urls=list(dict.fromkeys(r['url'] for p in parts for r in p['resources']))
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        repos=dict(pool.map(repo_check,repo_keys))
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        refs=dict(pool.map(reference_check,urls))
    audit={'checkedAt':DATE,'repoChecks':repos,'referenceChecks':refs}
    (RESEARCH/'link-audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2))
    for name,part in zip(names,parts):
        key_map={k:v.get('key',k) for k,v in repos.items()}
        for r in part['repos']:
            original=r['key']
            r.update(repos[original])
        for d in part['directions']:
            d['repoKeys']=[key_map.get(key,key) for key in d['repoKeys']]
        for r in part['resources']:
            facts=refs[r['url']]
            r['verified']=facts['verified']
            r['checkedAt']=DATE
            r['verificationNote']=('已读取原始页面正文；'+facts.get('pageTitle','')) if facts['verified'] else facts.get('error','页面正文或反爬限制，未完整核验')
        (RESEARCH/name).write_text(json.dumps(part,ensure_ascii=False,indent=2))
    print(json.dumps({'repos':len(repos),'verifiedRepos':sum(r['verified'] for r in repos.values()),'references':len(refs),'verifiedReferences':sum(r['verified'] for r in refs.values()),'failedRepos':{k:v for k,v in repos.items() if not v['verified']},'failedReferences':{k:{a:b for a,b in v.items() if a!='excerpt'} for k,v in refs.items() if not v['verified']}},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
