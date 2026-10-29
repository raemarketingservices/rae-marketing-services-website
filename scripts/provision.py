import json, pathlib, urllib.request, urllib.error
from cloudflare_setup import account, call

databases=call(f'/accounts/{account}/d1/database')
db=next((d for d in databases if d['name']=='rae-apps'),None)
if not db: db=call(f'/accounts/{account}/d1/database','POST',{'name':'rae-apps'})
dbid=db['uuid']
call(f'/accounts/{account}/d1/database/{dbid}/query','POST',{'sql':pathlib.Path('migrations/0001_initial.sql').read_text()})
buckets=call(f'/accounts/{account}/r2/buckets').get('buckets',[])
if not any(b['name']=='rae-apps-files' for b in buckets):call(f'/accounts/{account}/r2/buckets','POST',{'name':'rae-apps-files'})
config=json.loads(pathlib.Path('wrangler.jsonc').read_text())
config['d1_databases'][0]['database_id']=dbid
pathlib.Path('wrangler.jsonc').write_text(json.dumps(config,indent=2))
print('D1 creada y migrada:',dbid)
print('R2 listo: rae-apps-files')

secrets=dict(line.split('=',1) for line in pathlib.Path('.dev.vars').read_text().splitlines() if '=' in line)
def resend(path,method='GET',data=None):
    req=urllib.request.Request('https://api.resend.com'+path,method=method,headers={'Authorization':'Bearer '+secrets['RESEND_API_KEY'],'Content-Type':'application/json','User-Agent':'RAE-setup'},data=json.dumps(data).encode() if data else None)
    with urllib.request.urlopen(req,timeout=20) as response:return json.load(response)
try:
    domains=resend('/domains')['data']
    domain=next((d for d in domains if d['name']=='raemarketingservices.com'),None)
    if not domain:domain=resend('/domains','POST',{'name':'raemarketingservices.com'})
    else:domain=resend('/domains/'+domain['id'])
    print('Dominio Resend:',domain['id'],domain.get('status'))
    zone=call('/zones?name=raemarketingservices.com')[0]['id']
    for record in domain.get('records',[]):
        name=record['name'];name=name if name.endswith('raemarketingservices.com') else name+'.raemarketingservices.com'
        existing=call(f'/zones/{zone}/dns_records?type={record["type"]}&name={name}')
        if any(item['content']==record['value'] for item in existing):continue
        data={'type':record['type'],'name':name,'content':record['value'],'ttl':1}
        if record.get('priority') is not None:data['priority']=record['priority']
        call(f'/zones/{zone}/dns_records','POST',data)
        print('DNS de correo creado:',record['type'],name)
    print('Resend verificación:',resend('/domains/'+domain['id']+'/verify','POST'))
except Exception as error:
    print('Resend/DNS pendiente:',str(error))
