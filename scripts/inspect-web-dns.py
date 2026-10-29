from cloudflare_setup import call
zone=call('/zones?name=raemarketingservices.com')[0]['id']
for domain in ['raemarketingservices.com','www.raemarketingservices.com']:
    records=call(f'/zones/{zone}/dns_records?name={domain}')
    print(domain,[{k:r.get(k) for k in ['id','type','name','content','proxied']} for r in records])
