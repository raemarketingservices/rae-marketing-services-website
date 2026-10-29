import json,os,pathlib,subprocess,urllib.request
from cloudflare_setup import account,call

config=json.loads(pathlib.Path('wrangler.jsonc').read_text())
db=config['d1_databases'][0]['database_id']
query=f'/accounts/{account}/d1/database/{db}/query'
if not call(query,'POST',{'sql':"SELECT key FROM files WHERE key='banners/initial'"})[0]['results']:
    target=pathlib.Path('.wrangler/initial-banner.jpg');target.parent.mkdir(exist_ok=True)
    request=urllib.request.Request('https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1200&q=80',headers={'User-Agent':'RAE-setup'})
    with urllib.request.urlopen(request,timeout=30) as response:target.write_bytes(response.read())
    cloud=dict(line.split('=',1) for line in pathlib.Path('.env.cloudflare').read_text().splitlines() if '=' in line)
    environment={**os.environ,**cloud,'WRANGLER_LOG_PATH':str(pathlib.Path('.wrangler/logs').resolve())}
    subprocess.run(['npx.cmd','wrangler','r2','object','put','rae-apps-files/banners/initial','--file',str(target),'--content-type','image/jpeg','--remote'],env=environment,check=True)
    call(query,'POST',{'sql':"INSERT OR IGNORE INTO files VALUES ('banners/initial',NULL,'image/jpeg')"})
data={'hero':{'heroMode':'image','customImageUrl':'/api/files/banners/initial'}}
call(query,'POST',{'sql':'INSERT OR IGNORE INTO site_config VALUES (1,?)','params':[json.dumps(data)]})
print('Banner inicial conservado en R2. Configuración previa respetada.')
