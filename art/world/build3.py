import bpy,shutil,math,numpy as np,json
from mathutils import Matrix,Vector,Quaternion
V3=lambda *a:np.array(a,float)
bpy.ops.wm.read_factory_settings(use_empty=True)
shutil.copy('src/vroid/HairSample_Male.vrm','/tmp/m.glb'); bpy.ops.import_scene.gltf(filepath='/tmp/m.glb')
for n in ('Icosphere','Hair001','Hairs','secondary'): bpy.data.objects.remove(bpy.data.objects[n])
arm=bpy.data.objects['Armature']; face=bpy.data.objects['Face']; body=bpy.data.objects['Body']
import bmesh
bm=bmesh.new(); bm.from_mesh(face.data)
for lo,hi,w in ((1.545,1.600,.030),(1.552,1.578,.022)):
    ed=[e for e in bm.edges if all(abs(v.co.x)<w and v.co.y>.085 and lo<v.co.z<hi for v in e.verts) and all(f.material_index==5 for f in e.link_faces)]
    bmesh.ops.subdivide_edges(bm,edges=ed,cuts=1,use_grid_fill=True,smooth=.6)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); bm.to_mesh(face.data); bm.free()
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------- skeleton: read, rename, new proportions
par={b.name:(b.parent.name if b.parent else None) for b in arm.data.bones}; P={b.name:np.array(b.head_local) for b in arm.data.bones}; order=[b.name for b in arm.data.bones]
def scale(n):
    if 'Head' in n or 'FaceEye' in n: return V3(1.40,1.46,1.50)
    if 'Neck' in n: return V3(1.1,1.1,.92)
    if 'UpperLeg' in n or 'LowerLeg' in n: return V3(1.12,1.12,.70)
    if 'Foot' in n or 'Toe' in n: return V3(1.5,1.28,1.35)
    if 'Shoulder' in n: return V3(.95,1.05,1)
    if 'UpperArm' in n: return V3(.80,1.1,1.1)
    if 'LowerArm' in n: return V3(.80,1.1,1.1)
    if any(k in n for k in('Hand','Thumb','Index','Middle','Ring','Little')): return V3(1.12,1.15,1.18)
    if 'HoodString' in n: return V3(1.05,1.05,.75)
    return V3(1.04,1.08,.84)
S={n:scale(n) for n in order}; N={}
for n in order:
    p=par[n]; N[n]=P[n].copy() if p is None else N[p]+S[p]*(P[n]-P[p])
# legs hang from the hips at their own spacing
FOOT=min(N[n][2]-S[n][2]*P[n][2] for n in order if n.endswith('_Foot')) ; 
for n in N: N[n]=N[n]-V3(0,0,FOOT)
FL=V3(-1,-1,1) # turn him round so he faces +Z in the browser
# ---------- face reshape in the original space
IRIS=None
def reshape(c):
    c=c.copy(); x,y,z=c.T.copy(); ax=abs(x); sg=np.sign(x); fr=ss(.0,.05,y); g=lambda a,a0,w:np.exp(-((a-a0)/w)**2)
    X,Y,Z=x.copy(),y.copy(),z.copy()
    # jaw and cheeks: full cheekbones, then a firm jaw and a rounded, not pointed, chin
    jaw=ss(1.578,1.530,z)*ss(-.03,.03,y); X=X*(1+.235*jaw*ss(.0,.03,ax)); Z=Z+.0050*jaw*ss(.022,.0,ax)*ss(1.53,1.505,z)
    X=X*(1+.045*g(z,1.572,.020)*fr*ss(.03,.07,ax)); Y=Y+.0045*g(ax,.050,.020)*g(z,1.562,.016)*fr
    # nose: rebuilt as a smooth form with a soft bridge, a rounded tip and real wings
    zc=np.clip(z,1.548,1.612); y0=np.interp(zc,BZ,BY30); y1=np.interp(zc,BZ,BY48); kq=(y0-y1)/(.048**2-.030**2); base=y0+kq*(.030**2-np.minimum(ax,.030)**2)
    t=np.clip((1.612-z)/(1.612-1.5685),0,1); h=.0035+.0160*t**1.35; sb=.0062+.0050*t
    under=ss(1.5535,1.5635,z); n=h*np.exp(-(ax/sb)**2)*under+.0125*g(ax,.0140,.0066)*g(z,1.5655,.0072)*ss(1.5555,1.5610,z)
    k=ss(.029,.021,ax)*ss(1.549,1.554,z)*ss(1.616,1.604,z)*ss(.075,.088,y); Y=Y*(1-k)+(base+n)*k
    Z=Z+.0042*g(z,1.566,.014)*ss(.034,.020,ax)*fr
    # mouth: wide, corners up
    m=g(z,1.5405,.0175)*fr*ss(.062,.030,ax); X=X*(1+.13*m); Z=Z+.0125*m*np.clip(ax/.030,0,1.15)**2-.0012*m; Y=Y-.0035*m*ss(.018,.034,ax)
    Z=Z-.0078*g(z,1.5385,.011)*fr*ss(.055,.03,ax)
    # eyes: further apart, taller than the original, same for every eye part
    ex=sg*.038; eye=np.exp(-(((ax-.038)/.031)**2+((z-1.603)/.0235)**2)**2)*ss(.04,.07,y)
    Z=Z+(z-1.600)*.36*eye; X=X+((x-ex)*.02+sg*.0040)*eye
    # brows sit lower and follow the eyes outwards
    b=g(z,1.633,.014)*fr*ss(.090,.075,ax); Z=Z-.0052*b; X=X+sg*.0030*b*ss(.0,.02,ax)
    if IRIS is not None and len(IRIS)==len(x):
        X=np.where(IRIS,X+(x-ex)*.13,X); Z=np.where(IRIS,Z+(z-1.6035)*.10,Z)
    Z=Z-.15*np.clip(1.598-z,0,.098)*ss(1.43,1.485,z)*ss(-.06,.02,y)
    ear=ss(.088,.098,ax)*ss(.05,.03,y)*ss(1.50,1.52,z); X=X-sg*.0035*ear
    return np.stack([X,Y,Z],1)
def lbs(o,c):
    me=o.data; nm=[g.name for g in o.vertex_groups]; out=np.zeros_like(c); tot=np.zeros(len(c))
    vi=[];gi=[];w=[]
    for v in me.vertices:
        for g in v.groups:
            if g.weight>0: vi.append(v.index);gi.append(g.group);w.append(g.weight)
    vi=np.array(vi);gi=np.array(gi);w=np.array(w); A=np.array([N.get(n,V3(0,0,0)) for n in nm]); B=np.array([P.get(n,V3(0,0,0)) for n in nm]); C=np.array([S.get(n,V3(1,1,1)) for n in nm])
    np.add.at(out,vi,w[:,None]*(A[gi]+C[gi]*(c[vi]-B[gi]))); np.add.at(tot,vi,w); return out/tot[:,None]*FL
def cos(d): a=np.empty(len(d)*3); d.foreach_get('co',a); return a.reshape(-1,3)
vrm=json.loads((lambda b:b[20:20+int.from_bytes(b[12:16],'little')])(open('/tmp/m.glb','rb').read())); groups=vrm['extensions']['VRM']['blendShapeMaster']['blendShapeGroups']
basis=cos(face.data.shape_keys.key_blocks[0].data); keys=[cos(k.data)-basis for k in face.data.shape_keys.key_blocks[1:]]
IRIS=np.zeros(len(basis),bool)
for p in face.data.polygons:
    if p.material_index in (2,3): IRIS[list(p.vertices)]=True
SMILE=.42*keys[30]+.50*keys[29]; rest=basis+SMILE
q_=abs(basis[:,0]); fq=basis[:,1]>.04; BZ=np.linspace(1.545,1.615,15)
fm_=np.zeros(len(basis),bool)
for p in face.data.polygons:
    if p.material_index==5: fm_[list(p.vertices)]=True
prof=lambda a:np.convolve(np.pad([np.average(basis[:,1],weights=1e-12+fm_*fq*np.exp(-((q_-a)/.004)**2-((basis[:,2]-zz)/.006)**2)) for zz in BZ],1,mode='edge'),[.25,.5,.25],'valid')
BY30=prof(.030); BY48=prof(.048); print('prof',BY30.round(3),BY48.round(3))
want={'Blink_L':'blinkL','Blink_R':'blinkR','A':'aa','O':'oh','Joy':'joy','Angry':'angry','Surprised':'surprised','Sorrow':'sad'}
shapes={}
for g in groups:
    if g['name'] in want: shapes[want[g['name']]]=lbs(face,reshape((rest if 'Blink' in g['name'] else basis)+sum((keys[b['index']]*b['weight']/100 for b in g['binds']),np.zeros_like(basis))))
shapes['calm']=lbs(face,reshape(basis+keys[29])); RS=reshape(rest); fb=lbs(face,RS); BAS=basis.copy(); face.shape_key_clear(); face.data.vertices.foreach_set('co',fb.ravel())
face.shape_key_add(name='Basis')
for n,c in shapes.items():
    kb=face.shape_key_add(name=n,from_mix=False); kb.data.foreach_set('co',c.ravel()); kb.value=0
face.active_shape_key_index=0
bc=cos(body.data.vertices)
# trousers bloused above the boots, sleeves gathered under the forearm wraps
mi=np.full(len(bc),-1)
for p in body.data.polygons:
    for v in p.vertices: mi[v]=p.material_index
x,y,z=bc.T.copy(); ax=abs(x)
k=(mi==1)&(ax>.30); t=ax[k]; g=1+.10*np.exp(-((t-.40)/.04)**2)-.42*ss(.43,.475,t)*ss(.645,.60,t)
bc[k,1]=.014+(y[k]-.014)*g; bc[k,2]=1.394+(z[k]-1.394)*g
k=(mi==2)&(z<.5); cx=np.sign(x[k])*(.05+.012*z[k]); g=1+.22*np.exp(-((z[k]-.37)/.045)**2)-.25*ss(.33,.27,z[k]); bc[k,0]=cx+(x[k]-cx)*g; bc[k,1]=-.02+(y[k]+.02)*g
orig=bc.copy(); hk=(mi==0)&(bc[:,2]>1.43)&(abs(bc[:,0])<.13); _I=IRIS; IRIS=None; bc[hk]=reshape(bc[hk]); nb=lbs(body,bc); body.data.vertices.foreach_set('co',nb.ravel())
# hidden skin under the clothes goes
import bmesh
bm=bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
bm.faces.ensure_lookup_table(); kill=[f for f in bm.faces if f.material_index==0 and not all((abs(orig[v.index][0])>.585)  for v in f.verts)]
bmesh.ops.delete(bm,geom=kill,context='FACES'); bm.to_mesh(body.data); bm.free()
# ---------- bones
REN={'Root':'root','J_Bip_C_Hips':'hips','J_Bip_C_Spine':'spine','J_Bip_C_Chest':'chest','J_Bip_C_UpperChest':'upperChest','J_Bip_C_Neck':'neck','J_Bip_C_Head':'head','J_Sec_C_Hood':'hood'}
def nn(n):
    if n in REN: return REN[n]
    s='L' if '_L_' in n else 'R'; t=n.split('_')[-1]
    if n.endswith('_end'): return None
    return {'FaceEye':'eye','HoodString1':'string1','HoodString2':'string2','ToeBase':'toes'}.get(t,t[0].lower()+t[1:])+s
W=lambda n:N[n]*FL
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT'); eb=arm.data.edit_bones
for b in eb: b.use_connect=False
for n in order:
    b=eb[n]; b.head=Vector(W(n)); b.tail=b.head+Vector((0,0,.05)); b.roll=0
for n in order:
    if nn(n) is None: eb.remove(eb[n])
hp=W('J_Bip_C_Hips'); hd=W('J_Bip_C_Head')
def nb_(n,p,h):
    b=eb.new(n); b.parent=eb[p]; b.head=Vector(h); b.tail=Vector(h)+Vector((0,0,.05)); return b
WAIST=float(N['J_Bip_C_Hips'][2]+.10)
KN=V3(.085,-.185,WAIST-.01)
for s,dx in (('L',.035),('R',-.03)):
    nb_(f'sash{s}1','J_Bip_C_Hips',KN+V3(dx*.3,0,-.01)); nb_(f'sash{s}2',f'sash{s}1',KN+V3(dx*.8,-.012,-.12)); nb_(f'sash{s}3',f'sash{s}2',KN+V3(dx,-.012,-.21))
H=lambda p:(N['J_Bip_C_Head']+S['J_Bip_C_Head']*(np.asarray(p)-P['J_Bip_C_Head']))*FL
nb_('hairFront','J_Bip_C_Head',H((0,.07,1.745))); nb_('hairBack','J_Bip_C_Head',H((0,-.05,1.745)))
bpy.ops.object.mode_set(mode='OBJECT')
for n in order:
    if nn(n): arm.data.bones[n].name=nn(n)
for o in (face,body):
    for g in list(o.vertex_groups):
        if g.name in order and nn(g.name) is None:
            # weights on end bones move to the parent
            pn=nn(par[g.name]); pg=o.vertex_groups.get(pn) or o.vertex_groups.new(name=pn)
            for v in o.data.vertices:
                for q in v.groups:
                    if q.group==g.index: pg.add([v.index],q.weight,'ADD')
            o.vertex_groups.remove(g)
# ---------- materials
def mat(n,img=None,alpha=False,col=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.8
    if img:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'out/{img}.png'); nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs['Alpha'],b.inputs['Alpha'])
    if col:
        a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; nt.links.new(a.outputs['Color'],b.inputs['Base Color'])
    return m
fm=[mat('brow','brow',1),mat('mouth','mouth'),mat('iris','iris',1),mat('highlight','highlight',1),mat('white','white',1),mat('face','face'),mat('lash','lash',1),mat('line','line',1),None]
for i,m in enumerate(fm):
    if m: face.data.materials[i]=m
bm=bmesh.new(); bm.from_mesh(face.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==8],context='FACES'); bm.to_mesh(face.data); bm.free(); face.data.materials.pop(index=8)
for i,n in enumerate(('body','tops','bottoms','shoes')): body.data.materials[i]=mat(n,n)
# ---------- mesh helper: verts (final space), faces, weights, uv or colour
def add(name,verts,faces,weights,m,uv=None,col=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    lv=np.array([l.vertex_index for l in me.loops])
    if uv is not None: L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',np.asarray(uv,float)[lv].ravel())
    if col is not None: c=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT'); c.data.foreach_set('color',np.c_[np.asarray(col,float),np.ones(len(verts))].ravel())
    for p in me.polygons: p.use_smooth=smooth
    gs={}
    for i,w in enumerate(weights):
        for b,x in w.items():
            if x>.001: gs.setdefault(b,o.vertex_groups.new(name=b) if b not in gs else gs[b]).add([i],float(x),'REPLACE')
    o.parent=arm; md=o.modifiers.new('Armature','ARMATURE'); md.object=arm
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return o
lin=lambda s:np.array([((int(s[i:i+2],16)/255)+.055)/1.055 if int(s[i:i+2],16)>10 else 0 for i in (0,2,4)])**2.4
# ---------- hair
rng=np.random.default_rng(11)
C=V3(0,.008,1.671)
def surf(a,e,r=0.0):   # a: turn round the head (0 front), e: 0 rim .. 1 crown
    e=np.clip(e,-.25,1.15); th=e*math.pi/2; R=V3(.109,.116,.089)+r
    front=max(0,math.cos(a)); ct=max(0,math.cos(th))**.78; d=V3(math.sin(a)*ct*R[0],math.cos(a)*ct*R[1],math.sin(th)*R[2]*(1+.10*front))
    lump=1+.035*math.sin(3*a+1)+.03*math.sin(5*a+2*e*3)
    return C+d*V3(lump,lump,1)+V3(0,0,-.034*max(0,-math.cos(a)))
vs=[];fs=[];uvs=[]
def tube(pts,width,thick,ups,k=7,ph=0):
    b0=len(vs); n=len(pts)
    for i,p in enumerate(pts):
        t=i/(n-1); tan=pts[min(i+1,n-1)]-pts[max(i-1,0)]; tan/=np.linalg.norm(tan)+1e-9; sd=np.cross(tan,ups[i]); sd/=np.linalg.norm(sd)+1e-9; up=np.cross(sd,tan)
        pr=min(1,(t/.22+.08))*(1-ss(.45,1.0,t)**1.3*.93)
        for j in range(k):
            q=2*math.pi*j/k; cx,cy=math.cos(q),math.sin(q); cy=cy if cy<0 else abs(cy)**.8
            vs.append(p+sd*cx*width*pr+up*cy*thick*pr*(1.0 if cy>0 else .5)); uvs.append(((j/k*.9+ph)%1 if j else ph%1,1-t))
    for i in range(n-1):
        for j in range(k): a=b0+i*k+j; b=b0+i*k+(j+1)%k; fs.append((a,b,b+k,a+k))
    fs.append(tuple(b0+(n-1)*k+j for j in range(k)))
# solid core, so no scalp shows between locks
nu,nv=32,9; b0=len(vs)
for i in range(nv):
    for j in range(nu): a=2*math.pi*j/nu; c=max(0,math.cos(a)); e0=.03+.20*c; e=e0+(1-e0)*i/(nv-1); vs.append(surf(a,e,-.016-.008*(i==0))); uvs.append((j/nu,.12))
for i in range(nv-1):
    for j in range(nu): a=b0+i*nu+j; b=b0+i*nu+(j+1)%nu; fs.append((a,b,b+nu,a+nu))
fs.append(tuple(b0+j for j in range(nu))[::-1])
def lock(a0,e0,a1,e1,lift,w,th,wave,curl,n=15):
    pts=[];up=[]; s=rng.uniform(0,6.28)
    for i in range(n):
        t=i/(n-1); a=a0+(a1-a0)*t+wave*math.sin(t*7.2+s)*min(1,t*1.6)*.62; e=e0+(e1-e0)*t
        r=-.013*(1-ss(0,.22,t))+lift*math.sin(math.pi*min(1,t*1.02))**.8+curl*.8*ss(.6,1,t)
        p=surf(a,e,r); p=p+V3(0,0,curl*.55*ss(.6,1,t)**2); o=p-C; pts.append(p); up.append(o/np.linalg.norm(o))
    tube(pts,w,th,up,ph=rng.uniform())
for ring,(cnt,e0,e1,w) in enumerate(((24,.55,.04,.0165),(21,.80,.24,.0175),(16,1.0,.48,.018),(9,1.08,.74,.018))):
    for i in range(cnt):
        a=2*math.pi*(i+.5*(ring%2))/cnt+rng.uniform(-.1,.1); a=(a+math.pi)%(2*math.pi)-math.pi; f=max(0,math.cos(a))
        if ring==0 and f>.5: continue
        d=.55*(1 if rng.random()<.75 else -1); back=max(0,-math.cos(a))
        lock(a-d*.5,e0+rng.uniform(-.08,.08),a+d*rng.uniform(.3,.8),e1-.10*back*(ring==0)+rng.uniform(-.06,.09),.4*(ring==3)*-.01+.013+.012*f+rng.uniform(0,.016)*(ring<3),w*rng.uniform(.75,1.25),.0150,rng.uniform(.22,.38),rng.uniform(.012,.030)*(1 if ring<2 else .5),16)
# swept-up front: locks leave the hairline, rise, then wave over to one side
for i,a in enumerate(np.linspace(-1.18,1.18,22)):
    lock(a,.03+.03*abs(a)+rng.uniform(-.04,.03),a+rng.uniform(.30,.95),.66+rng.uniform(-.2,.25),.020+.013*math.cos(a)+rng.uniform(-.004,.010),.0160*rng.uniform(.8,1.3),.0150,rng.uniform(.24,.42),rng.uniform(.010,.030),18)
# short curls that roll off the front edge, leaving the forehead open
for a in (-1.15,-.92,-.62,-.25,.12,.48,.82,1.12):
    lock(a-.34,.46,a+.20+rng.uniform(-.1,.1),.07-.05*abs(a)+rng.uniform(-.05,.05),.024,.0155*rng.uniform(.8,1.2),.012,.34,rng.uniform(.018,.032),17)
for a,a1,e1 in ((-.80,-.55,-.10),(-.30,-.52,-.04),(2.6,2.9,-.2)):
    lock(a,.40,a1,e1,.026,.0070,.0055,.26,.016,14)
hv=np.array(vs); low=np.array([H(p) for p in hv]); hw=[]
for p in hv:
    r=ss(.095,.155,np.linalg.norm(p-C)); up=ss(1.72,1.82,p[2])*.75*(.35+.65*r); f=ss(-.06,.08,p[1]); hw.append({'head':1-up,'hairFront':up*f,'hairBack':up*(1-f)})
add('Hair',low,fs,hw,mat('hair','hair'),uv=uvs)
# ---------- cloth and leather pieces (vertex colours, one material)
vc=mat('trim',col=True); av=[];af=[];aw=[];ac=[]
def grid(pts,wts,cols,closed=True,flip=False):  # pts[i][j]
    b0=len(av); n=len(pts);m=len(pts[0])
    for i in range(n):
        for j in range(m): av.append(pts[i][j]); aw.append(wts[i][j] if isinstance(wts[i],list) else wts[i]); ac.append(cols[i][j] if isinstance(cols[i],list) else cols[i])
    for i in range(n-1):
        for j in range(m if closed else m-1): a=b0+i*m+j; b=b0+i*m+(j+1)%m; af.append((a,b,b+m,a+m))
gold,org,dk,br,cr=map(lin,('DDA046','E07F2C','3A2820','6B432B','F3E3C6'))
# waist sash follows the hoodie's own outline
bv=cos(body.data.vertices); gm=np.zeros(len(bv),int)
for p in body.data.polygons:
    for v in p.vertices: gm[v]=p.material_index
ring=bv[(gm==1)&(abs(bv[:,2]-WAIST)<.05)&(abs(bv[:,0])<.24)]
K=40; rad=[]; cy=(ring[:,1].max()+ring[:,1].min())/2
for j in range(K):
    q=2*math.pi*j/K; d=np.array([math.sin(q),-math.cos(q)]); pr=(ring[:,:2]-[0,cy]); ang=np.arctan2(pr[:,0],-pr[:,1]); df=abs((ang-q+math.pi)%(2*math.pi)-math.pi); near=pr[df<.28]; rad.append(np.linalg.norm(near,axis=1).max() if len(near) else .17)
rad=np.array(rad); rad=(rad+np.roll(rad,1)+np.roll(rad,-1))/3
prof=[(-.046,.000),(-.044,.012),(-.030,.017),(-.018,.011),(-.004,.018),(.012,.019),(.022,.011),(.034,.016),(.044,.011),(.046,.000)]
pc=[org,org,org,gold*.7,org,org,gold*.7,org,org,org]
grid([[V3(math.sin(2*math.pi*j/K)*(rad[j]+o),cy-math.cos(2*math.pi*j/K)*(rad[j]+o),WAIST+h+.008*math.sin(2*math.pi*j/K*2+h*40)) for j in range(K)] for h,o in prof],[{'hips':.5,'spine':.5}]*len(prof),pc)
# knot
kz=V3(KN[0],cy-rad[int(round(math.atan2(KN[0],.15)/(2*math.pi)*K))%K]*math.cos(math.atan2(KN[0],.15))-.022,KN[2])
grid([[kz+V3(.036*math.cos(a)*math.sin(t),-.026*math.sin(a)*math.sin(t),.032*math.cos(t)) for a in np.linspace(0,2*math.pi,12,endpoint=False)] for t in np.linspace(.02,math.pi-.02,8)],[{'hips':.6,'spine':.4}]*8,[org*.92]*8)
for s,dx,ln in (('L',.045,.27),('R',-.035,.22)):
    rows=12; pts=[];wt=[];cl=[]
    for i in range(rows):
        t=i/(rows-1); w=.017+.016*t; z=-t*ln; yy=-.006-.016*math.sin(t*math.pi)-.010*t; c=kz+V3(dx*t**.8,yy,z)
        tip=.022*(t>.99); pts.append([c+V3(-w,0,tip*0),c+V3(-w*.5,-.007,0),c+V3(w*.1,-.003,-tip),c+V3(w*.6,-.008,0),c+V3(w,0,tip*0),c+V3(0,.006,0)])
        u=t*3; b=[max(0,1-abs(u-k-.3)) for k in range(3)]; b[2]=b[2] if u<2.3 else 1; q=sum(b); wt.append({f'sash{s}{k+1}':b[k]/q for k in range(3)}|({} )); cl.append(gold if t>.86 else org*(1-.15*(i%2)))
    grid(pts,wt,cl)
# forearm wraps: overlapping bands round the gathered sleeve
for s,sg,nm in (('L',1,'L'),('R',-1,'R')):
    e=W(f'J_Bip_{nm}_LowerArm'); h=W(f'J_Bip_{nm}_Hand'); d=h-e; sel=bv[(gm==1)&(bv[:,0]*sg>e[0]*sg+.02)]
    sgn=1 if e[0]>0 else -1; sel=bv[(gm==1)&(bv[:,0]*sgn>abs(e[0])+.02)]; yc,zc=np.median(sel[:,1]),np.median(sel[:,2]); bands=6; t0,t1=.44,.95
    for i in range(bands):
        a=t0+(t1-t0)*i/bands; b=a+(t1-t0)/bands*1.35; pts=[]
        for t,o in ((a,-.004),(a+.004,.0075),((a+b)/2,.0095),(b-.004,.0060),(b,-.006)):
            c=e+d*t; near=sel[abs(sel[:,0]-c[0])<.022]; r=np.percentile(np.hypot(near[:,1]-yc,near[:,2]-zc),99) if len(near)>5 else .045; r=min(r,.058-.010*t)
            pts.append([V3(c[0]+sgn*.010*math.sin(q+i),yc+(r+o)*math.cos(q),zc+(r+o)*math.sin(q)) for q in np.linspace(0,2*math.pi,18,endpoint=False)])
        cc=dk if i%2 else br
        if i in(0,bands-1): cc=gold
        grid(pts,[{f'lowerArm{s}':1}]*5,[cc*.6,cc,cc*1.1,cc,cc*.6])
# upper teeth: one curved row that sits just behind his upper lip
k=fm_&(abs(BAS[:,2]-1.5363)<.0006)&(abs(BAS[:,0])<.0215)&(BAS[:,1]>.08)
# verts on the upper side of the split are the ones that moved up with the smile
e_=RS[k]; o_=np.argsort(e_[:,0]); e_=e_[o_]; u_=np.linspace(-1,1,49); w_=abs(e_[:,0]).max(); print('teeth half width',w_,'z',e_[:,2].min(),e_[:,2].max(),len(e_))
up=np.array([max((q for q in e_ if abs(q[0]-x)<w_*.14),key=lambda q:q[2],default=e_[np.argmin(abs(e_[:,0]-x))]) for x in u_*w_]); fz=np.polyfit(u_,up[:,2],4); fy=np.polyfit(u_,up[:,1],4); pts=[];cl=[]
for rr,(dz,dy) in enumerate(((.004,-.0035),(-.001,-.0030),(-.0050,-.0032),(-.0082,-.0045))):
    pts.append([H((x*w_*.96,np.polyval(fy,x)+dy-.0045*x*x,np.polyval(fz,x)+dz*(1-.80*x*x if dz<0 else 1)-(.0006*abs(math.sin(x*w_*.96/.0052*math.pi))*(-1) if rr==3 else 0))) for x in u_])
    cl.append([lin('FBF6EE')*(.90 if abs(((x*w_*.96/.0066)%1)-0)<.10 else 1)*(1-.10*abs(x)) for x in u_])

# boot shafts
for nm in 'LR':
    k=W(f'J_Bip_{nm}_LowerLeg'); f=W(f'J_Bip_{nm}_Foot'); sh=bv[(gm==3)&(bv[:,0]*(1 if f[0]>0 else -1)>0)]; top=sh[:,2].max(); cy0=f[1]-.008
    sg=1 if f[0]>0 else -1; pr=[(top-.045,.062,.080),(top-.01,.064,.076),(top+.02,.064,.070),(top+.06,.068,.072),(top+.10,.076,.080),(top+.125,.082,.086),(top+.128,.092,.096),(top+.150,.096,.100),(top+.168,.092,.096),(top+.168,.070,.074)]
    cc=[br,br*1.05,dk,br*1.1,br*1.15,br,gold,gold*1.05,gold,dk]; pts=[];wt=[]
    for i,(zz,rx,ry) in enumerate(pr):
        t=np.clip((zz-f[2])/(k[2]-f[2]),0,1); cx=f[0]+(k[0]-f[0])*t; c_y=cy0+(k[1]-f[1])*t; pts.append([V3(cx+rx*math.cos(q),c_y+ry*math.sin(q)*(1.0 if math.sin(q)>0 else 1.0),zz-.012*math.cos(q-math.pi/2)*(i>5)) for q in np.linspace(0,2*math.pi,20,endpoint=False)])
        w=float(ss(top-.03,top+.06,zz)); wt.append({f'foot{nm}':1-w,f'lowerLeg{nm}':w})
    grid(pts,wt,cc)
    for h in (.035,.078): # straps
        zz=top+h; t=np.clip((zz-f[2])/(k[2]-f[2]),0,1); cx=f[0]+(k[0]-f[0])*t; r=.070+.1*(h-.03); w=float(ss(top-.03,top+.06,zz))
        grid([[V3(cx+(r+o)*math.cos(q),cy0+(k[1]-f[1])*t+(r+.004+o)*math.sin(q),zz+u+.006*math.sin(q+1)) for q in np.linspace(0,2*math.pi,20,endpoint=False)] for u,o in ((-.011,-.004),(-.009,.006),(.009,.006),(.011,-.004))],[{f'foot{nm}':1-w,f'lowerLeg{nm}':w}]*4,[dk]*4)
add('Trim',av,af,aw,vc,col=ac)
exec(open('simplehead.py').read())
ch=fb[(abs(fb[:,0])<.03)&(fb[:,1]<-.06)][:,2].min(); ej=mount2(arm,ch,W('J_Bip_C_Neck')[:2])
_h=bpy.data.objects['Head']; _n=W('J_Bip_C_Neck'); _gs={k:(_h.vertex_groups.get(k) or _h.vertex_groups.new(name=k)) for k in ('head','upperChest')}; _c=0
for _v in _h.data.vertices: # the foot of the neck stays in the collar when the head looks up
    _p=_v.co; _r=math.hypot(_p.x-_n[0],_p.y-_n[1]); _t=max(0,min(1,(ch-.005-_p.z)/.05))
    if _r<.09 and _t>0: _gs['head'].add([_v.index],1-_t,'REPLACE'); _gs['upperChest'].add([_v.index],_t,'REPLACE'); _c+=1
print('neck',_c,'chin',ch,'lowest',min(v.co.z for v in _h.data.vertices),'neck bone',_n)
exec(open('cast.py').read()); more(arm,np.array([0,W('J_Bip_C_Neck')[:2][1]-.030,ch+.168+.022]))
for n in ('Hair','Face'): bpy.data.objects.remove(bpy.data.objects[n])
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
for n,sx in (('eyeL',1),('eyeR',-1)): b=arm.data.edit_bones[n]; b.head=Vector(ej*np.array([sx,1,1])); b.tail=b.head+Vector((0,0,.05)); b.roll=0
bpy.ops.object.mode_set(mode='OBJECT')
# ---------- move clips over
def kk(file):
    before=set(bpy.data.objects); acts=set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=f'src/kaykit/{file}.glb'); new=set(bpy.data.objects)-before
    a=[o for o in new if o.type=='ARMATURE'][0]; return a,new,set(bpy.data.actions)-acts
MAP={'hips':'hips','spine':'spine','chest':'chest','head':'head'}
for s,t in (('l','L'),('r','R')): MAP.update({f'upperArm{t}':f'upperarm.{s}',f'lowerArm{t}':f'lowerarm.{s}',f'hand{t}':f'hand.{s}',f'upperLeg{t}':f'upperleg.{s}',f'lowerLeg{t}':f'lowerleg.{s}',f'foot{t}':f'foot.{s}',f'toes{t}':f'toes.{s}'})
sc=bpy.context.scene; sc.render.fps=30
def use(a,name):
    a.animation_data_create()
    for tr in a.animation_data.nla_tracks: tr.mute=True
    act=next((x for x in acts if x.name.split('.')[0]==name),None) or next(x for x in acts if x.name.startswith(name)); a.animation_data.action=act; a.animation_data.action_slot=act.slots[0]; return act
def pose(a,f):
    sc.frame_set(int(f),subframe=f-int(f)); bpy.context.view_layer.update(); return {b.name:(a.matrix_world@b.matrix).copy() for b in a.pose.bones}
rest={b.name:b.matrix_local.copy() for b in arm.data.bones}
CURL={'L':1,'R':-1}
TW={'lowerArm':.6,'hand':1.15}
def bake(clip,out,S=None):
    act=use(src,clip); f0,f1=act.frame_range; dst=bpy.data.actions.new(out); arm.animation_data_create(); arm.animation_data.action=None; frames=[]
    for ff,f in enumerate(range(int(round(f0)),int(round(f1))+1) if S is None else [float(S['tf'](i) if 'tf' in S else K(i,S['tmap'])) for i in range(S['n'])]):
        M=pose(src,f); G={}
        for b in arm.data.bones:
            n=b.name; pr=b.parent.name if b.parent else None; loc=rest[pr].inverted()@rest[n] if pr else rest[n]; base=(G[pr]@loc) if pr else rest[n].copy()
            if n in MAP:
                s=MAP[n]; R=(M[s].to_quaternion()@T0[s].to_quaternion().inverted())@rest[n].to_quaternion()
                p=base.translation.copy()
                if n=='hips': p=rest['hips'].translation+(M[s].translation-T0[s].translation)*ratio
                tw=TW.get(n[:-1],0)
                if tw: R=R@rest[n].to_quaternion().inverted()@Quaternion((1,0,0),tw)@rest[n].to_quaternion()
                G[n]=Matrix.LocRotScale(p,R,None)
            elif n[:-1] in('index1','index2','index3','middle1','middle2','middle3','ring1','ring2','ring3','little1','little2','little3'):
                amt={'i':.22,'m':.32,'r':.40,'l':.46}[n[0]]; G[n]=base@rest[n].to_quaternion().inverted().to_matrix().to_4x4()@Matrix.Rotation(amt*CURL[n[-1]],4,'Y')@rest[n].to_quaternion().to_matrix().to_4x4()
            else: G[n]=base
        if S: G=body(ff,G,S)
        frames.append({b.name:((rest[b.parent.name].inverted()@rest[b.name]).inverted()@(G[b.parent.name].inverted()@G[b.name]) if b.parent else Matrix()) for b in arm.data.bones})
    arm.animation_data.action=dst; nf=len(frames); t=np.arange(nf)
    slot=dst.slots.new('OBJECT','Armature') if not len(dst.slots) else dst.slots[0]; arm.animation_data.action_slot=slot
    lay=dst.layers.new('L'); st=lay.strips.new(type='KEYFRAME'); bag=st.channelbag(slot,ensure=True)
    def curve(path,i,v,group):
        c=bag.fcurves.new(path,index=i); k=[0] if np.ptp(v)<1e-5 else t; c.keyframe_points.add(len(k)); c.keyframe_points.foreach_set('co',np.c_[np.asarray(k,float),np.asarray(v)[k]].ravel()); c.update()
    for b in arm.data.bones:
        n=b.name; arm.pose.bones[n].rotation_mode='QUATERNION'
        Q=np.array([list(fr[n].to_quaternion()) for fr in frames])
        for a in range(1,nf):
            if Q[a]@Q[a-1]<0: Q[a]*=-1
        if n not in MAP and np.ptp(Q,axis=0).max()<1e-5 and abs(Q[0]-[1,0,0,0]).max()<1e-5: continue
        for a in range(4): curve(f'pose.bones["{n}"].rotation_quaternion',a,Q[:,a],n)
        if n=='hips':
            L_=np.array([list(fr[n].translation) for fr in frames])
            for a in range(3): curve('pose.bones["hips"].location',a,L_[:,a],n)
    dst.use_fake_user=True; return dst
import struct,json
def grip_():
    d=open('stage/public/builder2.glb','rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); k=j['skins'][0]; a=j['accessors'][k['inverseBindMatrices']]; v=j['bufferViews'][a['bufferView']]; i=[j['nodes'][q]['name'] for q in k['joints']].index('handR')
    m=np.frombuffer(d,'<f4',16,28+n+v.get('byteOffset',0)+a.get('byteOffset',0)+64*i).reshape(4,4).T; g=np.linalg.inv(m)[:3,:3]; C=np.array([[1,0,0],[0,0,-1],[0,1,0]]); return Matrix((np.array(rest['handR'].to_3x3()).T@C@g).tolist())
GRIP=grip_(); print('bones grip',[[round(x,2) for x in q] for q in GRIP])
exec(open('craft.py').read())
exec(open('craft2.py').read())
CL={'General':{'Idle_A':'idle','Idle_B':'idle2','Hit_B':'hit','Death_A':'fallA','Death_B':'fallB','PickUp':'pickup','Interact':'interact'},'MovementBasic':{'Walking_A':'walk','Running_A':'run','Jump_Full_Short':'jump'},
 'Tools':{'Chopping':'chop','Fishing_Cast':'cast','Fishing_Idle':'fish','Fishing_Bite':'bite','Fishing_Reeling':'reel','Fishing_Catch':'catch','Holding_A':'hold','Hammering':'hammer','Digging':'dig','Working_A':'work'},'MovementAdvanced':{'Dodge_Left':'diveL','Dodge_Right':'diveR','Sneaking':'sneak'},'CombatMelee':{'Melee_Unarmed_Attack_Kick':'kick'},
 'CombatRanged':{'Ranged_Magic_Raise':'raise','Ranged_Magic_Spellcasting_Long':'spell','Ranged_Magic_Summon':'summon'},'Simulation':{'Cheering':'cheer','Waving':'wave','Lie_StandUp':'getup','Lie_Idle':'lie','Sit_Floor_Idle':'sit','Push_Ups':'pushups'}}
done=[]
for file,cl in CL.items():
    src,new,acts=kk(file); use(src,'T-Pose'); T0=pose(src,1); ratio=rest['hips'].translation.z/T0['hips'].translation.z
    for a_,b_ in cl.items():
        d_=bake(a_,b_); done.append(d_); d_.name=b_; print('clip',b_,int(d_.frame_range[1]),flush=True)
    for o_,(f_,c_,S_) in CRAFT.items():
        if f_==file: d_=bake(c_,'CF_'+o_,S_); done.append(d_); print('clip',o_,int(d_.frame_range[1]),'ratio',round(ratio,2),flush=True)
    for o in new: bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a not in done: bpy.data.actions.remove(a)
for a in done:
    if a.name.startswith('CF_'): a.name=a.name[3:]
sc.frame_start=0; sc.frame_end=10; arm.animation_data.action=done[0]
for o in bpy.data.objects: o.select_set(True)
print('bones',len(arm.data.bones),'tris',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'})
bpy.ops.export_scene.gltf(filepath='stage/public/people.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_optimize_animation_size=True,export_vertex_color='MATERIAL',export_normals=True,export_morph_normal=False,export_yup=True,export_extras=False)
