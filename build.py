import json,base64,mimetypes,pathlib,re,shutil
P=pathlib.Path
assets={'/'+str(x.relative_to('assets')):[mimetypes.guess_type(x)[0],base64.b64encode(x.read_bytes()).decode()] for x in P('assets').rglob('*') if x.is_file()}
sql=[q.strip() for f in sorted(P('migrations').glob('*.sql')) for q in f.read_text().split(';') if q.strip()]
js='const resources='+json.dumps(assets)+';const schema='+json.dumps(sql)+';\n'
for file in ['security','db','html','desk','content','index']:
 s=P('src/'+file+'.js').read_text()
 js+=re.sub(r'^import .*?;\n','',s,flags=re.S|re.M)+'\n'
P('dist/server').mkdir(exist_ok=True,parents=True)
P('dist/server/index.js').write_text(js)
