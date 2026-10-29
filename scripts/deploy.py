import json, pathlib, subprocess, os
from cloudflare_setup import account,call

name='rae-marketing-services'
cloud=dict(line.split('=',1) for line in pathlib.Path('.env.cloudflare').read_text().splitlines() if '=' in line)
secrets=dict(line.split('=',1) for line in pathlib.Path('.dev.vars').read_text().splitlines() if '=' in line)
secrets['APP_URL']='https://raemarketingservices.com'
config=json.loads(pathlib.Path('wrangler.jsonc').read_text())
deployment={'compatibility_date':config['compatibility_date'],'compatibility_flags':['nodejs_compat'],
    'env_vars':{key:{'type':'secret_text' if key in ['ADMIN_PASSWORD','CLERK_SECRET_KEY','RESEND_API_KEY','GA_SERVICE_ACCOUNT_JSON'] else 'plain_text','value':value} for key,value in secrets.items()},
    'd1_databases':{'DB':{'id':config['d1_databases'][0]['database_id']}},
    'r2_buckets':{'FILES':{'name':'rae-apps-files'}}}
projects=call(f'/accounts/{account}/pages/projects')
body={'name':name,'production_branch':'main','deployment_configs':{'production':deployment}}
if any(p['name']==name for p in projects):call(f'/accounts/{account}/pages/projects/{name}','PATCH',body)
else:call(f'/accounts/{account}/pages/projects','POST',body)
process_env={**os.environ,**cloud,'WRANGLER_LOG_PATH':str(pathlib.Path('.wrangler/logs').resolve())}
subprocess.run(['npx.cmd','wrangler','pages','deploy','dist','--project-name',name,'--branch','main','--commit-dirty=true'],env=process_env,check=True)
for domain in ['raemarketingservices.com','www.raemarketingservices.com']:
    current=call(f'/accounts/{account}/pages/projects/{name}/domains')
    if not any(d['name']==domain for d in current):call(f'/accounts/{account}/pages/projects/{name}/domains','POST',{'name':domain})
    print('Dominio asociado:',domain)
print('Pages publicado. Verificar DNS y activación del dominio antes de confirmar acceso.')
