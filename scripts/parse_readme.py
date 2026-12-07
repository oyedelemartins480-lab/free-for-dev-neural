import re, json, sys
src=open(sys.argv[1],encoding='utf-8').read().split('\n')
cats=[];cur=None;last=None
link=re.compile(r'^(\s*)[\*\-]\s+\[([^\]]+)\]\(([^)\s]+)\)\s*[-–—:]?\s*(.*)$')
for line in src:
    if line.startswith('## '):
        t=line[3:].strip()
        if t.lower().startswith('table of contents'): cur=None; continue
        cur={'name':t,'services':[]}; cats.append(cur); last=None; base=None; continue
    if cur is None: continue
    m=link.match(line)
    if m:
        ind=len(m.group(1).replace('\t','    '))
        name,url,desc=m.group(2),m.group(3),m.group(4)
        if base is None: base=ind
        if ind>base and last is not None:
            last['desc']+=(' ' if last['desc'] else '')+f"{name}: {desc}".strip()
            continue
        last={'name':name.strip(),'url':url,'desc':desc.strip()}
        cur['services'].append(last); continue
    m2=re.match(r'^\s+[\*\-]\s+(.*)$',line)
    if m2 and last is not None and len(last['desc'])<600:
        last['desc']+=(' ' if last['desc'] else '')+m2.group(1).strip()
cats=[c for c in cats if c['services']]
def clean(s):
    s=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',s); s=re.sub(r'[*_`]','',s); s=re.sub(r'\s+',' ',s).strip()
    return s[:420]+('…' if len(s)>420 else '')
for c in cats:
    seen=set();out=[]
    for s in c['services']:
        k=s['name'].lower()
        if k in seen: continue
        seen.add(k); s['desc']=clean(s['desc']); s['name']=clean(s['name']); out.append(s)
    c['services']=out
json.dump(cats,open(sys.argv[2],'w'),ensure_ascii=False)
for c in cats: print(len(c['services']),c['name'])
print('TOTAL',sum(len(c['services']) for c in cats))
