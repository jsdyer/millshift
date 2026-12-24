"""Prepare monthly vectors retaining missing cells and quality flags, with a revision summary."""
import csv,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
folder=ROOT/'captures'
dest=ROOT/'web' if (ROOT/'web').is_dir() else ROOT
editions={}
for file in sorted(folder.glob('check-*.json')):
    meta=json.loads(file.read_text())
    editions.pop(meta['file'],None)
    editions[meta['file']]=meta
def load(m):
    p=folder/m['file']
    if hashlib.sha256(p.read_bytes()).hexdigest()!=m['csv_sha256']:raise ValueError(p)
    result={}
    for r in csv.DictReader(p.open()):
        key='|'.join(r[k] for k in ('region','category','measure'))
        s=result.setdefault(key,{'v':r['vector'],'d':{}})
        if r['month'] in s['d'] or r['vector']!=s['v']: raise ValueError(key)
        s['d'][r['month']]=[float(r['value']) if r['value'] else None,r['status']]
    return result
data=load(meta)
revised=[]
if len(editions)>1:
    previous=load(list(editions.values())[-2])
    for key,s in data.items():
        before=previous.get(key,{}).get('d',{})
        for m,point in s['d'].items():
            if m in before and before[m]!=point: revised.append([key,m,before[m],point])
months=sorted({m for s in data.values()for m in s['d']})
for s in data.values():s['d']=[s['d'].get(m) for m in months]
out=dict(series=data,months=months,download=meta['file'],checked=meta['captured_utc'],editions=len(editions),revised=revised)

print(len(months),'months',len(data),'series')

# Deliberately separate the older classification. No interpolation across the break.
import zipfile,io
old=json.loads((folder/'archive.json').read_text())
z=folder/old['file']
if hashlib.sha256(z.read_bytes()).hexdigest()!=old['sha256']:raise ValueError(z)
archive={}
with zipfile.ZipFile(z) as handle:
    rows=csv.DictReader(io.TextIOWrapper(handle.open('16100045.csv'),encoding='utf-8-sig'))
    for row in rows:
        if row['Standard Classification of Goods (SCG)']!='Total softwood, production [4407.10]':continue
        if row['SCALAR_FACTOR']!='thousands' or row['UOM']!='Cubic metres':raise ValueError('Unit mismatch')
        archive.setdefault(row['GEO'],{})[row['REF_DATE']]=[float(row['VALUE']) if row['VALUE'] else None,row['STATUS']]
out['archive']=archive
(dest/'data.js').write_text('const MILLS='+json.dumps(out,separators=(',',':'))+';\n')
print('Historical softwood output',sum(len(v) for v in archive.values()))
