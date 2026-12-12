"""Verify deployed public assets against the saved source files."""
import argparse
import concurrent.futures
import datetime
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--base',default='https://wulinjun007.github.io/sidework-atlas/evolution/')
    parser.add_argument('--content-commit',default='')
    args=parser.parse_args()
    names=['index.html','app.js','styles.css','data.js','atlas.json','assets/mark.svg','assets/growth.svg']
    def inspect(name):
        url=args.base.rstrip('/')+'/'+name
        request=urllib.request.Request(url,headers={'Cache-Control':'no-cache','User-Agent':'SidepathAtlasQA/1.0'})
        with urllib.request.urlopen(request,timeout=25) as response:
            body=response.read()
            expected=(ROOT/name).read_bytes()
            return {'file':name,'url':url,'status':response.status,'sha256':hashlib.sha256(body).hexdigest(),'expectedSha256':hashlib.sha256(expected).hexdigest(),'matches':body==expected,'bytes':len(body)}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        checks=list(pool.map(inspect,names))
    result={'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'site':args.base,'contentCommit':args.content_commit,'allMatch':all(c['matches'] for c in checks),'files':checks}
    (ROOT/'qa/deployment-verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print(json.dumps(result,ensure_ascii=False,indent=2))
    raise SystemExit(0 if result['allMatch'] else 1)

if __name__=='__main__':main()
