import json, pathlib, urllib.request, urllib.error

def env(path):
    return dict(line.split('=', 1) for line in pathlib.Path(path).read_text().splitlines() if '=' in line)

secrets = env('.dev.vars')
cloud = env('.env.cloudflare')
checks = [
    ('Cloudflare token', 'https://api.cloudflare.com/client/v4/user/tokens/verify', cloud['CLOUDFLARE_API_TOKEN']),
    ('Cloudflare accounts', 'https://api.cloudflare.com/client/v4/accounts', cloud['CLOUDFLARE_API_TOKEN']),
    ('Clerk', 'https://api.clerk.com/v1/users?limit=1', secrets['CLERK_SECRET_KEY']),
    ('Resend domains', 'https://api.resend.com/domains', secrets['RESEND_API_KEY']),
]
for name, url, token in checks:
    try:
        request = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token, 'User-Agent': 'RAE-setup'})
        with urllib.request.urlopen(request, timeout=20) as response:
            data = json.load(response)
            if name == 'Cloudflare accounts':
                print(name, [{'id': a['id'], 'name': a['name']} for a in data.get('result', [])])
            elif name == 'Resend domains':
                print(name, [{'name': d['name'], 'status': d['status']} for d in data.get('data', [])])
            else:
                print(name, response.status, data.get('success', True) if isinstance(data,dict) else True)
    except urllib.error.HTTPError as error:
        data = json.load(error)
        print(name, error.code, data.get('errors', data.get('message', 'Access rejected')))
    except Exception as error:
        print(name, type(error).__name__)
