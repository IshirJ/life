"""Index the legacy sources (../../src) into top-level chunks so the new shell can reuse pure logic verbatim.
A chunk starts at a column-0 line that begins a statement and runs until the next such line."""
import re,os,sys
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src')
ORDER=['index.html','secure.js','ext.js','more.js','ui2.js','ui3.js','icons.js','ui4.js','feat.js','grades26.js','journey.js','premium.js','nutri.js','coach.js','skin.js','nov30.js','ux5.js']
NAME=re.compile(r'^(?:async\s+)?(?:function\s*\*?\s*([A-Za-z_$][\w$]*)|(?:const|let|var)\s+([A-Za-z_$][\w$]*))')
def chunks(fn):
    s=open(os.path.join(SRC,fn),encoding='utf8').read()
    if fn=='index.html':
        m=re.search(r'<script>\s*\n?const KEY=',s); a=s.index('const KEY=');b=s.index('/*@@EXT@@*/');s=s[a:b]
    out=[];cur=None
    for ln in s.split('\n'):
        if ln and not ln[0].isspace() and ln[0] not in '})]' :
            m=NAME.match(ln)
            cur={'file':fn,'name':(m.group(1) or m.group(2)) if m else None,'lines':[ln]};out.append(cur)
        elif cur: cur['lines'].append(ln)
    for c in out:
        c['src']='\n'.join(c['lines']);del c['lines']
        # extra names declared on the same statement: const a=..,b=..
    return out
def index():
    allc=[]
    for f in ORDER: allc+=chunks(f)
    return allc
if __name__=='__main__':
    allc=index()
    if len(sys.argv)>1 and sys.argv[1]=='map':
        for f in ORDER:
            cs=[c for c in allc if c['file']==f]
            print('==',f,len(cs));print(' '.join(f"{c['name'] or '·'}:{len(c['src'])}" for c in cs))
    elif len(sys.argv)>2 and sys.argv[1]=='show':
        for n in sys.argv[2:]:
            for c in allc:
                if c['name']==n: print(f"/* {c['file']} */\n{c['src']}\n")
    elif len(sys.argv)>2 and sys.argv[1]=='deps':
        names={c['name'] for c in allc if c['name']}
        for n in sys.argv[2:]:
            for c in allc:
                if c['name']==n:
                    ids=set(re.findall(r'[A-Za-z_$][\w$]*',c['src']))
                    print(n,'<-',c['file'],len(c['src']),':',' '.join(sorted((ids&names)-{n})))
