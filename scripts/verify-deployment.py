import json,urllib.request,urllib.error
from cloudflare_setup import account,call

domains=call(f'/accounts/{account}/pages/projects/rae-marketing-services/domains')
print('Domaines:',[{k:d.get(k) for k in ['name','status','verification_data','validation_data']} for d in domains])
for url in ['https://raemarketingservices.com','https://raemarketingservices.com/api/config','https://raemarketingservices.com/api/admin/session','https://rae-marketing-services.pages.dev','https://www.raemarketingservices.com']:
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'RAE-check'}),timeout=20) as response:
            content=response.read()
            print(url,response.status,response.url,content[:80].decode(errors='replace') if '/api/' in url else ('RAE' if b'RAE' in content else 'Other page'))
    except Exception as error:print(url,type(error).__name__,str(error))
