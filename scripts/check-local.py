import json, pathlib, urllib.request, urllib.error, http.cookiejar

base='http://127.0.0.1:8788/api/'
jar=http.cookiejar.CookieJar()
client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
def call(path,method='GET',data=None,origin='http://127.0.0.1:5174'):
    req=urllib.request.Request(base+path,method=method,headers={'Content-Type':'application/json','Origin':origin},data=json.dumps(data).encode() if data is not None else None)
    try:
        with client.open(req) as response:return response.status,json.load(response)
    except urllib.error.HTTPError as error:return error.code,json.load(error)

assert call('businesses')[0]==401
assert call('admin/login','POST',{'password':'wrong'})[0]==401
assert call('config','PATCH',{'hero':{}},origin='https://untrusted.example')[0]==403
settings=dict(line.split('=',1) for line in pathlib.Path('.dev.vars').read_text().splitlines() if '=' in line)
assert call('admin/login','POST',{'password':settings['ADMIN_PASSWORD']})[0]==200
assert call('admin/session')[1]['authenticated'] is True
assert call('messages')[1]==[]
assert call('businesses')[1]==[]
assert all(cookie.name=='rae_admin' and cookie.has_nonstandard_attr('HttpOnly') for cookie in jar)
assert call('config','PATCH',{'hero':{'customImageUrl':'javascript:alert(1)'}})[0]==400
assert call('admin/logout','POST',{})[0]==200
assert call('admin/session')[1]['authenticated'] is False
assert call('businesses')[0]==401
assert call('invoices')[0]==401
assert call('files')[0]==401
print('Admin password, HttpOnly cookie, CSRF, empty records and anonymous denial: passed.')
