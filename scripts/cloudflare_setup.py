import json, pathlib, urllib.request, urllib.error, sys

cloud=dict(line.split('=',1) for line in pathlib.Path('.env.cloudflare').read_text().splitlines() if '=' in line)
base='https://api.cloudflare.com/client/v4'
account=cloud['CLOUDFLARE_ACCOUNT_ID']
def call(path, method='GET', data=None):
    req=urllib.request.Request(base+path,method=method,headers={'Authorization':'Bearer '+cloud['CLOUDFLARE_API_TOKEN'],'Content-Type':'application/json','User-Agent':'RAE-setup'},data=json.dumps(data).encode() if data is not None else None)
    try:
        with urllib.request.urlopen(req,timeout=30) as response:
            result=json.load(response)
            if not result.get('success'): raise RuntimeError(str(result.get('errors')))
            return result.get('result')
    except urllib.error.HTTPError as error:
        result=json.load(error)
        raise RuntimeError(str(result.get('errors',[]))) from None

if __name__=='__main__':
    for label,path in [('zones','/zones?name=raemarketingservices.com'),('pages',f'/accounts/{account}/pages/projects'),('d1',f'/accounts/{account}/d1/database'),('r2',f'/accounts/{account}/r2/buckets')]:
        try:
            result=call(path)
            if isinstance(result,dict):result=result.get('buckets',[])
            print(label,[{k:item.get(k) for k in ['id','uuid','name','status','subdomain','domains'] if k in item} for item in result])
        except Exception as error:print(label,str(error))
