"""More people from the same skeleton: other hair, a long tunic, a beard. Runs inside build3.py after the head is mounted."""
W1=np.array([1.,1,1])
CY=.026
def shell(th,ph,o=0.):
    """A point on the hair volume. th: 0 is the front, 180 the back. ph: 0 is the crown, 90 the widest line."""
    t,p=np.radians(th),np.radians(ph); return np.array([(.190+o)*np.sin(t)*np.sin(p),CY-(.182+o)*np.cos(t)*np.sin(p),.050+(.178+o)*np.cos(p)])
def nrm(q): d=q-np.array([0,CY,.05]); return d/np.linalg.norm(d)
def strand(pts,w,th,shade,taper=(.5,.9,1,.95,.7,.15)):
    C=np.array(pts); N=np.array([nrm(q)*[1,1,.5] for q in C]); V,F,_,d=HA.sweep(C,N,w,th,6,taper=taper); sh=np.clip(d,.35,1.1)[:,None]; return Part(V,F,W1*(.45+.5*sh*shade),mat='hair')
def core(low):
    f=lambda p:np.interp(np.abs(np.degrees(np.arctan2(p[:,0],-(p[:,1]-CY)))),*low)
    c=iso(lambda p:smax(ell(p,(0,CY,.050),(.181,.174,.170)),f(p)-p[:,2],.016),(-.24,-.22,-.2),(.24,.25,.28),.019,col=W1*.5,mat='hair'); c.f=[q[::-1] for q in c.f]; return c
LOW=([0,35,60,80,100,125,180],[.105,.098,.06,.02,.01,-.05,-.10])
def longhair():
    P=[core(([0,35,60,80,100,125,180],[.105,.098,.05,-.03,-.10,-.13,-.14]))]; r=np.random.default_rng(3)
    for lay,(n,o,zl) in enumerate(((15,.006,-.37),(14,.018,-.33))):
        for k in range(n):
            th=78+(282-78)*(k+.5*lay)/(n-.5*(1-lay)); q=[shell(th*.9+18 if lay else th,10+80*i/5,o+.004*np.sin(i+k)) for i in range(6)]; e=q[-1]; zl_=zl+.03*np.sin(k*2.3)+(.07 if abs(th-180)>80 else 0)
            for i in range(1,6): u=i/5; q.append(np.array([e[0]*(1-.10*u)+.008*np.sin(u*5+k),e[1]*(1-.02*u)+.016*u*(1 if e[1]>.05 else .2),e[2]+(zl_-e[2])*u]))
            P.append(strand(q,.046,.016,.8+.3*((k*7)%5)/4,taper=(.4,.9,1,1,.95,.25)))
    for k in range(9):                                                            # a side parting
        s=1 if k>3 else -1; u=(k-4)/4 if k>3 else (k-4)/4; a=shell(25 if k>3 else 15,28,.012); th=u*88; P.append(strand([a*(1-t)+shell(th,28+47*t,.014)*t+np.array([0,-.02*np.sin(t*3.1),0]) for t in np.linspace(0,1,7)],.036,.016,.85+.25*(k%3)/2))
    return P
def bunhair():
    P=[core(LOW)]
    for k in range(20):
        th=k*18; e=75 if abs(((th+180)%360)-180)<70 else 95; e=e+(22 if 130<th<230 else 0); a=shell(th,e,.004); b=np.array([0,.10,.225]); P.append(strand([a*(1-t)+b*t+nrm(a*(1-t)+b*t)*(.055*np.sin(t*np.pi)) for t in np.linspace(0,1,7)],.040,.014,.8+.3*(k%3)/2,taper=(.5,1,1,.9,.7,.5)))
    b=iso(lambda p:ell(p,(0,.115,.262),(.078,.072,.066)),(-.12,0,.15),(.12,.24,.36),.017,col=W1*.75,mat='hair'); b.f=[q[::-1] for q in b.f]; P.append(b)
    for k in range(6): a=k*60; P.append(strand([np.array([0,.115,.262])+np.array([np.cos(np.radians(a+t*200))*.078*np.sin(.5+t*1.9),np.sin(np.radians(a+t*200))*.072*np.sin(.5+t*1.9),.072*np.cos(.5+t*1.9)]) for t in np.linspace(0,1,7)],.030,.012,1))
    for s in (-1,1): P.append(strand([shell(s*(40+30*t),62+50*t,.012) for t in np.linspace(0,1,6)],.022,.012,1,taper=(.5,1,.9,.7,.4,.1)))
    return P
def crophair():
    P=[core(LOW)]; r=np.random.default_rng(9)
    for k in range(64):
        u=(k+.5)/64; ph=math.degrees(math.acos(1-1.05*u)); th=(k*137.5)%360
        if ph>70 and abs(((th+180)%360)-180)<60: continue
        a=shell(th,ph,.0); d=np.array([.35,-.55,.75]); n=nrm(a); d=d-n*(d@n)*.4; d/=np.linalg.norm(d); P.append(strand([a+d*.075*t+n*.022*np.sin(t*2.4) for t in np.linspace(0,1,4)],.034,.018,.8+.35*r.random(),taper=(.8,1,.95,.7,.45,.1)))
    return P
def beard():
    f=lambda p:smax(ell(p,(0,-.030,-.105),(.128,.140,.090)),-ell(p*[1,1,1],(0,-.17,-.078),(.050,.06,.020)),.01)
    b=iso(lambda p:smax(smax(f(p),p[:,2]+.050-.55*np.abs(p[:,0]),.012),p[:,1]-.01,.012),(-.17,-.22,-.24),(.17,.04,.05),.016,col=W1*.8,mat='hair'); b.f=[q[::-1] for q in b.f]; return [b]
def more(arm,off):
    M={k:SC.material(n) for k,n in dict(hair='hair3').items()}
    for n,f in (('HairLong',longhair),('HairBun',bunhair),('HairCrop',crophair),('Beard',beard)):
        ps=f()
        for p in ps: p.v=p.v*1.06+off
        o=SC.build(n,ps,M,'head'); o.parent=arm; q=o.modifiers.new('Armature','ARMATURE'); q.object=arm; print('cast',n,sum(len(x.f) for x in ps))
    # a long tunic: the hoodie's hem carried down to the knees, following both legs
    hp=np.array(arm.data.bones['hips'].head_local); kn=np.array(arm.data.bones['lowerLegL'].head_local); n=28; rows=8; V=[];F=[];wt=[]
    for r in range(rows):
        u=r/(rows-1); z=hp[2]+.10+(kn[2]-.03-hp[2]-.10)*u; rx=.178+.060*u+.006*np.sin(u*9); ry=.150+.070*u
        for k in range(n):
            a=2*math.pi*k/n; fl=1+.045*u*math.sin(a*7); x=rx*math.cos(a)*fl; V.append((x,hp[1]+ry*math.sin(a)*fl,z)); leg=max(0,(u-.2)/.8)*.75; s=.5+.5*max(-1,min(1,x/.09)); wt.append({'hips':1-leg,'upperLegL':leg*s,'upperLegR':leg*(1-s)})
    for r in range(rows-1):
        for k in range(n): a=r*n+k; b=r*n+(k+1)%n; F.append((a,a+n,b+n,b))
    me=bpy.data.meshes.new('Tunic'); me.from_pydata(V,[],F); me.update(); o=bpy.data.objects.new('Tunic',me); bpy.context.collection.objects.link(o)
    for q in me.polygons: q.use_smooth=True
    col=me.color_attributes.new('Color','FLOAT_COLOR','POINT')
    for i in range(len(V)): r=i//n; col.data[i].color=(.42,.42,.42,1) if r==rows-2 else (1,1,1,1)
    mt=bpy.data.materials.new('tunic'); mt.use_nodes=True; nt=mt.node_tree; at=nt.nodes.new('ShaderNodeVertexColor'); at.layer_name='Color'; nt.links.new(at.outputs[0],nt.nodes['Principled BSDF'].inputs[0]); me.materials.append(mt)
    G={k:o.vertex_groups.new(name=k) for k in ('hips','upperLegL','upperLegR')}
    for i,w in enumerate(wt):
        for k,v in w.items():
            if v>0: G[k].add([i],v,'REPLACE')
    o.parent=arm; q=o.modifiers.new('Armature','ARMATURE'); q.object=arm
