import base64,json,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
paths=['.gitignore','.env.example','package.json','package-lock.json','index.html','vite.config.js','README.md','.openai/hosting.json']
for directory in ['src','public','server','scripts','tests','drizzle','docs']:
 paths += [str(p.relative_to(root)) for p in (root/directory).rglob('*') if p.is_file() and '__pycache__' not in str(p)]
result=[]
for path in sorted(set(paths)):
 p=root/path
 if not p.is_file():continue
 binary=p.suffix in ['.woff','.woff2','.ttf','.png','.jpg']
 result.append({'path':'apps/operations/'+path,'content':base64.b64encode(p.read_bytes()).decode() if binary else p.read_text(),'encoding':'base64' if binary else 'utf-8'})
p=root/'.github/workflows/operations-ci.yml'
result.append({'path':'.github/workflows/operations-ci.yml','content':p.read_text(),'encoding':'utf-8'})
print(json.dumps(result,ensure_ascii=False))
