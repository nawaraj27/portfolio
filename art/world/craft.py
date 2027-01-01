# Body mechanics added on top of a source clip: hip and spine twist, weight shift, planted feet, second hand on the tool.
# Armature space: he faces -Y, his left is +X, up is +Z. Yaw + turns him to his left; pitch + leans forward; roll + leans left.
def K(i,keys):
    x=np.array([k[0] for k in keys],float); y=np.array([k[1] for k in keys],float)
    if i<=x[0]: return y[0]
    if i>=x[-1]: return y[-1]
    h=np.diff(x); d=np.diff(y)/h; m=np.zeros(len(x))
    for a in range(1,len(x)-1):
        if d[a-1]*d[a]>0: w1=2*h[a]+h[a-1]; w2=h[a]+2*h[a-1]; m[a]=(w1+w2)/(w1/d[a-1]+w2/d[a])
    a=min(np.searchsorted(x,i,side='right')-1,len(h)-1); t=(i-x[a])/h[a]
    return (2*t**3-3*t*t+1)*y[a]+(t**3-2*t*t+t)*h[a]*m[a]+(-2*t**3+3*t*t)*y[a+1]+(t**3-t*t)*h[a]*m[a+1]
def RQ(yaw=0,pitch=0,roll=0): r=math.radians; return Quaternion((0,0,1),r(yaw))@Quaternion((1,0,0),r(pitch))@Quaternion((0,1,0),r(roll))
RP=lambda n:rest[n].translation
def frame3(d,pole):
    d=d.normalized(); p=(pole-d*pole.dot(d)).normalized(); return Matrix((d,p,d.cross(p))).transposed()
def two(G,a,b,c,goal,pole,restpole):
    """Two-bone reach: a and b turn so that joint c lands on goal, bending toward pole."""
    A=G[a].translation.copy(); l1=(RP(b)-RP(a)).length; l2=(RP(c)-RP(b)).length; v=goal-A; L=min(max(v.length,.05),(l1+l2)*.998); u=v.normalized()
    k=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(0,l1*l1-k*k)); p=(pole-u*pole.dot(u)).normalized(); J=A+u*k+p*h; E_=A+u*L
    R1=(frame3(J-A,pole if abs((J-A).normalized().dot(pole.normalized()))<.995 else u)@frame3(RP(b)-RP(a),restpole).transposed()).to_quaternion()@rest[a].to_quaternion()
    R2=(frame3(E_-J,pole if abs((E_-J).normalized().dot(pole.normalized()))<.995 else u)@frame3(RP(c)-RP(b),restpole).transposed()).to_quaternion()@rest[b].to_quaternion()
    return Matrix.LocRotScale(A,R1,None),Matrix.LocRotScale(J,R2,None),E_
def rebuild(G0,D,hip,over):
    G={}
    for b in arm.data.bones:
        n=b.name
        if b.parent is None: G[n]=G0[n].copy(); continue
        p=b.parent.name; M=G[p]@(G0[p].inverted()@G0[n])
        if n=='hips': M=Matrix.LocRotScale(hip,M.to_quaternion(),None)
        if n in D: M=Matrix.LocRotScale(M.translation,D[n]@M.to_quaternion(),None)
        if n in over: M=over[n](G,M)
        G[n]=M
    return G
def legs(over,foot):
    for s in 'LR':
        o=foot[s]; yaw,pitch=o['yaw'],o['pitch']; R=RQ(yaw,pitch); tgt=RP(f'foot{s}')+Vector((o['x'],o['y'],o['z']))
        # heel lifts about the ball of the foot, so the toes stay down
        ball=RP(f'toes{s}')-RP(f'foot{s}'); tgt+=RQ(yaw)@ball-R@ball; pole=RQ(yaw*.7+(8 if s=='L' else -8))@Vector((0,-1,0)); store={}
        def up(G,M,s=s,tgt=tgt,pole=pole,store=store):
            G[f'upperLeg{s}']=M; a,b,e=two(G,f'upperLeg{s}',f'lowerLeg{s}',f'foot{s}',tgt,pole,Vector((0,-1,0))); store['b']=b; store['e']=e; return a
        over[f'upperLeg{s}']=up; over[f'lowerLeg{s}']=lambda G,M,store=store:store['b']
        over[f'foot{s}']=lambda G,M,store=store,R=R,s=s:Matrix.LocRotScale(store['e'],R@rest[f'foot{s}'].to_quaternion(),None)
        over[f'toes{s}']=lambda G,M,s=s,yaw=yaw,pitch=pitch:Matrix.LocRotScale(M.translation,RQ(yaw,pitch*.12)@rest[f'toes{s}'].to_quaternion(),None)
def arm_to(over,s,goal,pole,w=1,turn=None):
    store={}
    def up(G,M):
        G[f'upperArm{s}']=M; g=goal(G); a,b,e=two(G,f'upperArm{s}',f'lowerArm{s}',f'hand{s}',g,pole,Vector((0,1,0))); store.update(b=b); return Matrix.LocRotScale(M.translation,M.to_quaternion().slerp(a.to_quaternion(),w),None)
    def lo(G,M): return Matrix.LocRotScale(M.translation,M.to_quaternion().slerp(store['b'].to_quaternion(),w),None)
    def ha(G,M): return M if turn is None else Matrix.LocRotScale(M.translation,M.to_quaternion().slerp(turn(G),w),None)
    over[f'upperArm{s}']=up; over[f'lowerArm{s}']=lo; over[f'hand{s}']=ha
Z=[(0,0)]
def body(i,G0,S):
    """S holds key lists. Returns the new pose for output frame i."""
    k=lambda n:K(i,S.get(n,Z)); D={}; tot=Quaternion()
    for b in ('hips','spine','chest'): D[b]=RQ(k(b+'Y'),k(b+'P'),k(b+'R'))
    yaw=k('hipsY')+k('spineY')+k('chestY'); pit=k('hipsP')+k('spineP')+k('chestP'); rol=k('hipsR')+k('spineR')+k('chestR')
    D['neck']=RQ(-yaw*.35,-pit*.25,-rol*.3); D['head']=RQ(-yaw*.5+k('headY'),-pit*.45+k('headP'),-rol*.5)
    D['shoulderR']=RQ(k('clavY'),0,k('clavR')); D['shoulderL']=RQ(k('clavLY'),0,k('clavLR'))
    hip=RP('hips')+Vector((k('hx'),k('hy'),k('hz'))); over={}
    legs(over,{s:dict(x=k(s+'x'),y=k(s+'y'),z=k(s+'z'),yaw=k(s+'yaw'),pitch=k(s+'p')) for s in 'LR'})
    if 'arms' in S: S['arms'](i,over,k)
    S['_']=S['_'] if '_' in S else None; G=rebuild(G0,D,hip,over)
    if S.get('twice'): S['_']=G['handR']; G=rebuild(G0,D,hip,over); S['_']=None
    return G
# ---- the throw: KayKit's Throw, retimed, with the body doing the work
THROW=dict(n=57,tmap=[(0,0),(18,15.5),(22,16.6),(25,19),(27,21.2),(30,24),(37,26.5),(56,40.5)],
 hipsY=[(0,0),(5,5),(20,-38),(23,-32),(26,16),(29,30),(37,26),(56,0)], spineY=[(0,0),(20,-6),(24,-10),(27,4),(30,10),(38,8),(56,0)], chestY=[(0,0),(21,-4),(25,-14),(28,6),(31,12),(38,9),(56,0)],
 hipsP=[(0,0),(20,-4),(27,6),(32,14),(40,10),(56,0)], spineP=[(0,0),(21,-8),(26,-4),(32,6),(56,0)], hipsR=[(0,0),(20,-6),(27,5),(56,0)], chestR=[(0,0),(21,-8),(27,14),(33,10),(56,0)],
 hx=[(0,0),(20,-.05),(28,.05),(38,.05),(56,0)], hy=[(0,0),(5,-.02),(20,.15),(23,.10),(28,-.17),(36,-.21),(56,0)], hz=[(0,0),(9,-.06),(20,-.07),(26,-.08),(31,-.14),(38,-.12),(50,-.01),(56,0)],
 clavY=[(0,0),(22,-10),(28,14),(56,0)], clavR=[(0,0),(22,8),(27,18),(36,0)],
 Ly=[(0,0),(9,0),(17,-.06),(22,-.24),(25,-.40),(42,-.40),(51,0)], Lz=[(0,0),(9,0),(17,.20),(21,.17),(25,0),(42,0),(47,.06),(51,0)], Lp=[(0,0),(9,0),(16,22),(22,-16),(26,0)], Lx=[(0,0),(9,0),(25,.03),(42,.03),(51,0)],
 Ry=[(0,0),(2,0),(9,.22),(26,.22),(31,.15),(42,.15),(51,0)], Rz=[(0,0),(2,0),(6,.05),(9,0),(27,0),(31,.03),(42,.01),(47,.05),(51,0)], Ryaw=[(0,0),(2,0),(9,-48),(23,-48),(29,-12),(42,-8),(51,0)], Rp=[(0,0),(22,0),(28,40),(40,36),(47,14),(51,0)])
# the throwing hand turns so that the ball lies in the palm: frame, where the fingers point, where the palm faces
TH=[(0,(0,-.9,-.3),(.2,-.3,.9)),(9,(-.4,-.3,.1),(0,-.3,.95)),(18,(-.5,.85,.1),(.1,-.2,.97)),(22,(-.3,.75,.55),(0,-.5,.85)),(25,(-.1,.25,.96),(.1,-.96,.25)),(27,(.05,-.45,.89),(.15,-.88,-.45)),(30,(.35,-.85,-.35),(.1,.35,-.93)),(56,(.2,-.6,-.75),(.5,.5,-.6))]
def throw_arms(i,over,k):
    f,n=[Vector([float(K(i,[(t[0],t[j][a]) for t in TH])) for a in range(3)]) for j in (1,2)]; n.normalize(); f=(f-n*f.dot(n)).normalized(); X=-f; Y=-n
    Q=(Matrix((X,Y,X.cross(Y))).transposed()@(rest['handR'].to_3x3().transposed()@Matrix(((1,0,0),(0,0,-1),(0,1,0)))).transposed()).to_quaternion(); w=float(K(i,[(0,0),(8,1),(29,1),(37,0)]))
    over['handR']=lambda G,M:Matrix.LocRotScale(M.translation,M.to_quaternion().slerp(Q,w),None)
THROW['arms']=throw_arms
# ---- the chop: KayKit's Chop, with the left hand brought onto the handle
CH_T=lambda i:K(i,[(0,0),(16,13),(20,14.4),(26,20.6),(30,23),(34,26)]) if i<=34 else K(i,[(34,106),(54,130)])
CHOP=dict(n=55,tf=CH_T,
 hipsY=[(0,0),(4,4),(18,-42),(21,-44),(25,6),(28,30),(35,27),(54,0)], spineY=[(0,0),(19,-12),(23,-14),(27,6),(30,10),(36,8),(54,0)], chestY=[(0,0),(19,-14),(23,-22),(27,8),(30,14),(36,10),(54,0)],
 hipsP=[(0,0),(19,-4),(27,8),(35,8),(54,0)], chestR=[(0,0),(20,-10),(27,8),(35,6),(54,0)], spineP=[(0,0),(20,-5),(27,4),(54,0)],
 hx=[(0,0),(20,-.04),(28,.05),(36,.04),(54,0)], hy=[(0,0),(20,.10),(23,.07),(28,-.10),(35,-.10),(54,0)], hz=[(0,0),(10,-.05),(20,-.05),(27,-.13),(30,-.16),(36,-.13),(54,0)],
 clavLY=[(0,0),(12,16),(36,16),(54,0)], clavY=[(0,0),(20,-8),(28,12),(54,0)],
 Ly=[(0,0),(3,0),(11,-.20),(42,-.20),(51,0)], Lz=[(0,0),(3,0),(7,.07),(11,0),(42,0),(46,.05),(51,0)], Lx=[(0,0),(3,0),(11,.05),(42,.05),(51,0)], Lyaw=[(0,0),(11,12),(42,12),(51,0)],
 Ry=[(0,0),(10,0),(17,.18),(40,.18),(49,0)], Rz=[(0,0),(10,0),(13,.05),(17,0),(40,0),(44,.05),(49,0)], Rx=[(0,0),(10,0),(17,-.05),(40,-.05),(49,0)], Ryaw=[(0,0),(10,0),(17,-38),(23,-38),(28,-14),(40,-14),(49,0)], Rp=[(0,0),(22,0),(28,28),(36,24),(44,8),(49,0)])
AXE=[ # frame, right hand, where the axe head points, where the blade faces
 (0,(-.34,-.22,.95),(.10,-.55,.80),(.1,-.85,-.5)),(9,(-.34,-.16,1.10),(-.05,-.10,.98),(.1,-.98,-.1)),(18,(-.36,.14,1.50),(-.10,.74,.66),(.22,-.62,.75)),(21,(-.37,.17,1.52),(-.10,.84,.53),(.22,-.50,.83)),
 (24,(-.24,-.26,1.54),(-.34,-.05,.93),(.48,-.86,.13)),(26,(-.06,-.52,1.16),(.06,-.86,.48),(.66,-.34,-.66)),(27,(-.01,-.54,1.00),(.16,-.96,.20),(.70,-.03,-.70)),(31,(.0,-.53,.97),(.17,-.97,.16),(.70,.0,-.71)),(34,(-.02,-.49,.97),(.16,-.97,.17),(.70,.0,-.71)),
 (41,(-.20,-.34,.98),(.06,-.72,.68),(.45,-.66,-.62)),(54,(-.34,-.22,.95),(.10,-.55,.80),(.1,-.85,-.5))]
# In the hand's own axes (three.js): fingers run along -x (right) or +x (left), the palm faces -y, the thumb +z.
# The handle crosses the palm at a slant, as it does in a real grip.
SL=math.radians(33); CV=Matrix(((1,0,0),(0,0,-1),(0,1,0))); GR={s:rest[f'hand{s}'].to_3x3().transposed()@CV for s in 'LR'}
def hold(s,u,b):
    g=-1 if s=='R' else 1; a=Vector((g*math.sin(SL),0,math.cos(SL))); c=Vector((g*math.cos(SL),0,-math.sin(SL)))
    u=Vector(u).normalized(); b=Vector(b); b=(b-u*b.dot(u)).normalized(); A=Matrix((a,c,a.cross(c))).transposed(); B=Matrix((u,b,u.cross(b))).transposed(); return B@A.transposed()
PALM={s:Vector(((-.072 if s=='R' else .072),-.036,0)) for s in 'LR'}
def axeQ(u,b): return (hold('R',u,b)@GR['R'].transposed()).to_quaternion()
_q=[axeQ(u,b) for _,_,u,b in AXE]
for a in range(1,len(_q)):
    if _q[a].dot(_q[a-1])<0: _q[a].negate()
def chop_arms(i,over,k):
    p=Vector([K(i,[(f,h[a]) for f,h,_,_ in AXE]) for a in range(3)]); q=Quaternion([K(i,[(AXE[n][0],_q[n][a]) for n in range(len(AXE))]) for a in range(4)]).normalized()
    wr=K(i,[(0,0),(9,1),(40,1),(52,0)]); w=K(i,[(0,0),(10,1),(39,1),(50,0)])
    slide=K(i,[(0,-.20),(18,-.12),(21,-.12),(27,-.20),(38,-.20)])
    arm_to(over,'R',lambda G:p,Vector((-.85,.45,-.35)),wr,lambda G:q)
    def left(): # worked out after the right hand is known
        H=CHOP.get('_'); T=(H.to_3x3().normalized()@GR['R']) if H else Matrix.Identity(3); a=T@Vector((-math.sin(SL),0,math.cos(SL))); b=T@Vector((-math.cos(SL),0,-math.sin(SL))); Lw=hold('L',a,b)
        return (H.translation if H else Vector((0,-.3,1)))+T@PALM['R']+a*float(slide)-Lw@PALM['L'],(Lw@GR['L'].transposed()).to_quaternion()
    arm_to(over,'L',lambda G:left()[0],Vector((.8,.1,-.6)),w,lambda G:left()[1])
CHOP['arms']=chop_arms; CHOP['twice']=True
# ---- the two-handed football throw-in: made by hand, no source clip
BALL=[(0,(0,-.30,1.02)),(8,(0,-.34,1.22)),(15,(0,-.22,1.90)),(22,(0,.16,1.88)),(25,(0,.10,1.94)),(28,(0,-.34,1.98)),(31,(0,-.74,1.72)),(34,(0,-.68,1.34)),(39,(0,-.48,1.04)),(56,(0,-.30,1.02))]
THROWIN=dict(n=57,tf=lambda i:0,
 hipsY=[(0,0),(20,-14),(24,-12),(29,10),(36,8),(56,0)], chestY=[(0,0),(22,-10),(25,-10),(30,10),(38,6),(56,0)],
 hipsP=[(0,0),(8,6),(22,-12),(26,-10),(31,14),(38,12),(56,0)], spineP=[(0,0),(8,4),(23,-16),(26,-14),(31,16),(38,14),(56,0)], chestP=[(0,0),(23,-16),(27,-12),(32,18),(39,14),(56,0)], headP=[(0,0),(23,6),(31,-10),(56,0)],
 hy=[(0,0),(8,.05),(20,.05),(25,-.12),(31,-.18),(38,-.17),(56,0)], hz=[(0,0),(9,-.10),(20,-.03),(25,-.06),(32,-.10),(40,-.08),(56,0)],
 Ly=[(0,0),(8,0),(18,-.34),(42,-.34),(52,0)], Lz=[(0,0),(8,0),(13,.12),(18,0),(42,0),(47,.05),(52,0)], Lp=[(0,0),(8,0),(13,12),(16,-14),(19,0)],
 Ry=[(0,0),(2,0),(8,.12),(42,.12),(52,0)], Rz=[(0,0),(2,0),(5,.04),(8,0),(28,0),(42,0),(47,.05),(52,0)], Rp=[(0,0),(21,0),(27,34),(34,42),(42,30),(52,0)],
 clavR=[(0,0),(16,16),(28,16),(36,0)], clavLR=[(0,0),(16,-16),(28,-16),(36,0)])
def in_arms(i,over,k):
    c=Vector([K(i,[(f,p[a]) for f,p in BALL]) for a in range(3)])+Vector((0,k('hy')*.8,k('hz'))); gap=K(i,[(0,.135),(28,.135),(34,.24),(56,.135)])
    q=K(i,[(0,0),(6,1),(42,1),(54,0)]); tip=K(i,[(0,-15),(10,35),(15,100),(25,120),(31,55),(35,10),(56,-15)]); f=Vector((0,-math.cos(math.radians(tip)),math.sin(math.radians(tip)))) # where the fingers point
    for s,sg in (('L',1),('R',-1)):
        n=Vector((-sg,0,0)); n=(n-f.cross(Vector((1,0,0)))*float(K(i,[(0,-.5),(10,0),(15,.45),(31,.45),(36,.6),(56,-.5)]))).normalized(); fx=(f-n*f.dot(n)).normalized(); X=fx*sg; Y=-n; W_=Matrix((X,Y,X.cross(Y))).transposed(); Q=(W_@GR[s].transposed()).to_quaternion()
        arm_to(over,s,lambda G,sg=sg,n=n,fx=fx:c-n*(gap+.03)-fx*.085,Vector((sg*.9,-.35,-.35)) if i<12 or i>32 else Vector((sg*.75,-.75,.1)),q,lambda G,Q=Q:Q)
THROWIN['arms']=in_arms
CRAFT={'Throw':('General','Throw',THROW),'Chop':('Tools','Chop',CHOP),'ThrowIn':('General','Throw',THROWIN)}
