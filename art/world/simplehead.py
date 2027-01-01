"""A clean, friendly stylised head: smooth rounded form, oval eyes, small smile, chunky wavy hair. Runs inside build2.py."""
import sys; sys.path.insert(0,'h2/blender')
import numpy as np, hair as HA, scene as SC
from geo import *
SK=srgb('#EDB994'); BL=srgb('#DE8A6A'); HD=srgb('#33201A'); HL=srgb('#7D5140'); DK=srgb('#2A1714')
def face_sdf(p):
    d=ell(p,(0,.012,.030),(.168,.166,.168)); d=smin(d,ell(p,(0,-.022,-.058),(.136,.132,.112)),.060); q=p*[1,1,1]; ax=np.abs(p[:,0]); m=np.c_[ax,p[:,1:]]
    d=smin(d,ell(m,(.070,-.098,-.060),(.052,.044,.042)),.040)                       # soft cheeks
    d=smin(d,ell(p,(0,-.168,-.032),(.020,.024,.017)),.016)                            # button nose
    e=ell(m,(.170,.018,-.018),(.022,.034,.044)); e=smax(e,-ell(m,(.192,.002,-.018),(.016,.019,.028)),.008); d=smin(d,e,.012)
    return smin(d,cap(p,(0,.018,-.10),(0,.030,-.30),.060,.064),.020)
def project(P,f,n=6,e=5e-4):
    for _ in range(n):
        g=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],-1)/(2*e); P=P-g*(f(P)/np.maximum((g*g).sum(1),1e-6))[:,None]*.8
    return P
def front(x,z,o=0.):
    """Depth of the face at (x, z), seen from the front, moved out by o."""
    x,z=np.broadcast_arrays(np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(z,float))); y=np.full(x.shape,-.30)
    a=np.full(x.shape,-.30); b=np.full(x.shape,.0)                                 # halving: outside at a, inside at b
    for _ in range(18): y=(a+b)/2; i=face_sdf(np.stack([x,y,z],-1))>0; a=np.where(i,y,a); b=np.where(i,b,y)
    return np.stack([x,y-o,z],-1)
def patch(cx,cz,rx,rz,o,col,dome=.004,rot=0,n=20,rings=5,key=None,mat='flat'):
    """An oval lying on the face with a slight dome. key: how flat it gets when the eye closes."""
    V=[front(cx,cz,o+dome)]; F=[]; K=[np.zeros(3)]
    for r in range(1,rings+1):
        t=np.linspace(0,2*np.pi,n,endpoint=False); k=r/rings; a=np.cos(t)*rx*k; b=np.sin(t)*rz*k; x=cx+a*np.cos(rot)-b*np.sin(rot); z=cz+a*np.sin(rot)+b*np.cos(rot); V.append(front(x,z,o+dome*(1-k*k)))
        if key: z2=cz+key[1]+b*key[0]-.10*rx*np.cos(t)**2*0-(1-(a/rx)**2)*.006+.006; K.append(front(x,z2,o+dome*(1-k*k))-V[-1])
    V=np.vstack([np.atleast_2d(v) for v in V]); K=np.vstack([np.atleast_2d(k) for k in K]); 
    for r in range(rings):
        for i in range(n):
            j=(i+1)%n
            if r==0: F.append((0,1+i,1+j))
            else: a=1+(r-1)*n; F.append((a+i,a+n+i,a+n+j,a+j))
    F=[f[::-1] for f in F]; p=Part(V,F,col,mat=mat); p.K=K; return p
def head():
    s=iso(face_sdf,(-.21,-.21,-.285),(.21,.20,.215),.0155,mat='skin'); s.v=project(s.v,face_sdf); s.f=[f[::-1] for f in s.f]; x,y,z=s.v.T; ax=abs(x)
    b=np.exp(-((ax-.094)/.030)**2-((z+.058)/.022)**2)*(y<-.03); inn=np.exp(-(((y-.004)/.016)**2+((z+.018)/.024)**2))*(ax>.166); sh=smooth(-.13,-.18,z)*(y>-.14)
    c=SK[None]*(1-.0*b[:,None]); c=c*(1-.55*b[:,None])+BL*.55*b[:,None]; c=c*(1-.35*inn[:,None]*np.array([.6,1,1])); s.c=c*(1-.30*sh[:,None]*np.array([.7,1,1.1])); P=[s]
    for sd,k in ((1,'blinkL'),(-1,'blinkR')):
        for q in ([(sd*.062,-.004,.0215,.0295,.0010,DK,.0050)],[(sd*.062+.006,.009,.0070,.0085,.0062,srgb('#FFFFFF'),.0012)],[(sd*.062-.006,-.016,.0036,.0042,.0058,srgb('#E9C6B0'),.0008)]):
            cx,cz,rx,rz,o,col,dm=q[0]; big=rx>.02; e=patch(cx,cz,rx,rz,o,col,dm,key=(.10,-.006) if big else (.02,-.004-(cz+.004)*.9)); e.keys={k:e.K}
            if not big: e.keys={k:e.K+np.array([0,.012,0])}                         # the highlights slip behind a closed eye
            P.append(e)
        t=np.linspace(0,1,9); bx=sd*(.030+.066*t); bz=.052+.013*np.sin(np.pi*(.15+.75*t))-.008*t; C=front(bx,bz,.0015); V,F,_,_=HA.sweep(C,np.tile([0,-1.,.1],(9,1)),.0092,.0052,8,taper=(.75,1,1,.85,.6,.25)); up=np.zeros_like(V); up[:,2]=.014; P.append(Part(V,F,HD,mat='brow',keys={'browUp':up}))
    # mouth: a smile line that can open
    t=np.linspace(-1,1,17); U=[]; L=[]; J=[]; W_=.040; up=lambda s:-.090+.0135*s*s
    rows=5; V=[]; K=[]
    for r in range(rows):
        k=r/(rows-1); th=.0052*np.sqrt(np.maximum(1-t**4,0))+.0006; z=up(t)+th/2-th*k; op=(.004-.030*k)*np.sqrt(np.maximum(1-t*t,0)); V.append(front(t*W_,z,.0022)); K.append(front(t*W_*1.06,z+op+.003*t*t,.0022)-V[-1])
    P.append(Part(np.vstack(V),grid_faces(17,rows,flip=True),srgb('#6E2A26'),mat='flat',keys={'joy':np.vstack(K)}))
    return P
# ---- hair: one soft volume with fat, neat waves swept up and to the side
def hull(p):
    d=ell(p,(0,.026,.048),(.186,.178,.166)); d=smin(d,ell(p,(.018,-.082,.166),(.130,.092,.058)),.05); return smin(d,ell(p,(-.01,.03,.178),(.150,.140,.060)),.05)
def line(p):
    az=np.degrees(np.arctan2(p[:,0],-(p[:,1]-.02))); return np.interp(abs(az),[0,35,55,72,86,104,125,180],[.108,.104,.082,.030,.034,.030,-.070,-.105])
def hairparts():
    HA.hull=hull; HA.line=line; HA.W0=np.array([-.085,.02,.205]); HA.CY=.02; HA.grad.__defaults__=(hull,1e-3); rng=np.random.default_rng(6); out=[]
    core=iso(lambda p:smax(hull(p)+.010,line(p)+.006-p[:,2],.016),(-.24,-.22,-.16),(.24,.25,.28),.017,col=HD*.85,mat='hair'); core.f=[f[::-1] for f in core.f]; out.append(core)
    i=np.arange(120)+.5; z=1-2*i/120; f=np.pi*(1+5**.5)*i; D=np.stack([np.sqrt(1-z*z)*np.cos(f),np.sqrt(1-z*z)*np.sin(f),z],-1); S=HA.onto(np.array([0,.02,.06])+D*.16); S=S[S[:,2]>line(S)+.012]; m=len(S)
    c=np.sin(S@np.array([14.,9,-11])); C,N=HA.trace(S,rng.uniform(.13,.19,m),.42*np.ones(m),rng.uniform(.17,.20,m),c*.8,.25*c+.20,-.004+rng.uniform(0,.007,m),.002*np.ones(m),n=9)
    for k in range(m):
        h_=hull(C[k]); C[k]=C[k]-HA.grad(C[k])*np.maximum(h_-.006,0)[:,None]
        ln=np.linalg.norm(np.diff(C[k],axis=0),axis=1).sum()
        if ln<.06: continue
        V,F,_,d=HA.sweep(C[k],N[k],min(1,ln/.15)*rng.uniform(.026,.036),.0135,6,taper=(.45,.85,1,.86,.55,.12)); sh=np.clip(d,.35,1.1)[:,None]; out.append(Part(V,F,(HD*(1-sh*.55)+HL*sh*.55)*1.0*(.75+.3*sh),mat='hair'))
    # the front: big soft waves that start at the hairline, lift and sweep over to one side
    for row,(n_,z0,ln_,w_,o_) in enumerate(((9,.0,.17,.030,.004),(8,.030,.20,.032,.010),(6,.062,.20,.030,.014))):
        for k in range(n_):
            u=(k+.5*(row%2))/(n_-1)*2-1; x0=u*(.140-.012*row); q=HA.onto(np.array([[x0,-.15+.45*x0*x0*4,.12+z0]]))[0]; P=[q]; h=-.35+.10*np.sin(k*2.1+row)
            for i in range(8):
                g=HA.grad(q[None])[0]; i=i*9/7; d=np.array([.42+.95*np.sin(i*.62+k*.5+row*.8),.55*(i/9),1-.55*(i/9)]); d-=g*(d@g); d/=np.linalg.norm(d); q=q+d*ln_/8; q=HA.onto(q[None],o_+.007*(k%2)+.014*np.sin(i/9*np.pi))[0]; P.append(q)
            P=np.array(P); V,F,_,d=HA.sweep(P,HA.grad(P),w_*(1-.18*abs(u)),.0165,6,taper=(.62,1,1,.85,.55,.10)); sh=np.clip(d,.4,1.1)[:,None]*(.55+.75*((k*7+row*3)%5)/4); out.append(Part(V,F,HD*(1-.6*sh)+HL*.6*sh,mat='hair'))
    return out
def mount2(arm,chin_z,neck_xy):
    off=np.array([0,neck_xy[1]-.030,chin_z+.168+.022]); F_=head(); H_=hairparts(); S_=1.06
    for p in F_+H_: p.v=p.v*S_+off; p.keys={k:d*S_ for k,d in p.keys.items()}
    M={k:SC.material(n) for k,n in dict(skin='skin2',hair='hair2',flat='ink',brow='brow2').items()}
    for n,ps in (('Head',F_),('Hair2',H_)):
        o=SC.build(n,ps,M,'head'); o.parent=arm; q=o.modifiers.new('Armature','ARMATURE'); q.object=arm
    return np.array([.066,-.05,0])+off
