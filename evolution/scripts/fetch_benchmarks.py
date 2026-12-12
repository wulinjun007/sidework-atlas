"""Record fresh, reproducible GitHub popularity candidate pools."""
import json
import subprocess
import urllib.parse
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
GROUPS=[
 ('benchmark-a.json',[
 ('AI工作流与自动化','topic:workflow-automation archived:false'),
 ('视频创作工具','topic:video-editing archived:false'),
 ('游戏与互动创作','topic:game-engine archived:false')]),
 ('benchmark-b.json',[
 ('交易与本地经营系统','topic:erp archived:false'),
 ('机器人与研发工具','topic:robotics archived:false')])]

def fetch(label,query):
    p=subprocess.run(['gh','api','-X','GET','search/repositories','-f','q='+query,'-f','sort=stars','-f','order=desc','-f','per_page=20'],capture_output=True,text=True,timeout=45,check=True)
    d=json.loads(p.stdout)
    repos=[]
    for i,r in enumerate(d['items']):
        repos.append({'rank':i+1,'key':r['full_name'],'url':r['html_url'],'stars':r['stargazers_count'],'description':r['description'],'license':(r.get('license') or {}).get('spdx_id'),'applicability':'候选用途：'+(r['description'] or r['full_name'])+'。仅为该主题热度候选，是否适合具体方向需另核任务、许可证和交付条件。'})
    return {'label':label,'query':query,'date':'2026-12-13','ranking':'Star数降序；公开、非归档仓库；Star不是质量分数','url':'https://github.com/search?q='+urllib.parse.quote(query)+'&type=repositories&s=stars&o=desc','totalCount':d['total_count'],'repos':repos}

def main():
    for name,queries in GROUPS:
        groups=[fetch(label,query) for label,query in queries]
        (ROOT/'research'/name).write_text(json.dumps(groups,ensure_ascii=False,indent=2))
        print(name,[(g['query'],len(g['repos']),g['repos'][0]['key']) for g in groups])

if __name__=='__main__':main()
