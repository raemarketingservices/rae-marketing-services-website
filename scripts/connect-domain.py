import json,pathlib
from cloudflare_setup import call

zone='4eccc0eb9da50d7d2435ed78384f617a'
record_id='ba497e1da8b6e227ebc4eaa81d01ecd5'
record=call(f'/zones/{zone}/dns_records/{record_id}')
if record['type']!='CNAME' or record['name']!='raemarketingservices.com':raise RuntimeError('El registro web cambió; revisar antes de continuar.')
if record['content'] not in ['10de92ed3431b9c3.vercel-dns-017.com','rae-marketing-services.pages.dev']:raise RuntimeError('El destino web cambió; revisar antes de continuar.')
backup=pathlib.Path('dns-web-backup.json')
if not backup.exists():backup.write_text(json.dumps(record,indent=2))
if record['content']!='rae-marketing-services.pages.dev':
    call(f'/zones/{zone}/dns_records/{record_id}','PATCH',{'content':'rae-marketing-services.pages.dev','proxied':True})
    print('CNAME web actualizado: Vercel -> RAE Cloudflare Pages')
www=call(f'/zones/{zone}/dns_records?name=www.raemarketingservices.com')
if not www:
    call(f'/zones/{zone}/dns_records','POST',{'type':'CNAME','name':'www.raemarketingservices.com','content':'rae-marketing-services.pages.dev','proxied':True,'ttl':1})
    print('CNAME www creado.')
elif not any(x['type']=='CNAME' and x['content']=='rae-marketing-services.pages.dev' for x in www):raise RuntimeError('www ya tiene registros; revisar antes de continuar.')
print('DNS de correo conservados. Ningún registro eliminado.')
