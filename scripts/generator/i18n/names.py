import json,re,sys
D=__file__.rsplit('/',1)[0]+'/'
rd=lambda f:[l.rstrip('\n').split('=') for l in open(D+f) if l.strip()]
A={a[0]:(a[1],a[2]) for a in rd('names_fr_adj.txt')}
B={a[0]:a[1] for a in rd('names_fr_base.txt')}
Q={a[0]:a[1] for a in rd('names_fr_qual.txt')}
def fr(n):
    s=n.lower().replace('  ',' '); adj=[]
    while True:
        # longest base that starts here
        b=max((k for k in B if s==k or re.match(re.escape(k)+r'(?=[ ,(]|$)',s)),key=len,default=None)
        w=s.split(' ',1)
        if b and not (w[0] in A and len(b)<=len(w[0])): break
        if len(w)==2 and w[0] in A: adj.append(w[0]); s=w[1]; continue
        return None,s
    f=B[b].endswith('/f'); out=B[b].removesuffix('/f'); s=s[len(b):]
    for a in adj: out+=' '+A[a][1 if f else 0]
    first=True
    while s.strip(' ,'):
        comma=s.startswith(','); s=s.strip(' ,')
        q=max((k for k in Q if s==k or re.match(re.escape(k)+r'(?=[ ,(]|$)',s)),key=len,default=None)
        if not q: return None,s
        out+=(', ' if comma else ' ')+Q[q]; s=s[len(q):]
    return out,None
if __name__=='__main__':
    N=json.load(open('/tmp/names.json')); ok={};miss=[]
    for i,n in enumerate(N):
        r,m=fr(n)
        if r: ok[n]=r
        else: miss.append((i,n,m))
    print(len(ok),len(miss))
    print('\n'.join(f'{i}|{n}' for i,n,m in miss))
