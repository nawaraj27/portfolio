# ---- moves made by hand for the living world. Hand goals are in metres from the ground; he faces -y, his left is +x.
def reach2(S):
    def f(i,over,k):
        sh=Vector((k('hx'),k('hy'),k('hz')))*.9
        for s,sg in (('L',1),('R',-1)):
            if s+'H' not in S: continue
            g=Vector([float(K(i,[(a,p[c]) for a,p in S[s+'H']])) for c in range(3)])+sh; pole=Vector([float(K(i,[(a,p[c]) for a,p in S.get(s+'E',[(0,(sg*.8,.45,-.45))])])) for c in range(3)])
            arm_to(over,s,lambda G,g=g:g,pole,float(K(i,S.get(s+'W',[(0,1)]))))
    S['arms']=f; return S
def cyc(n,f,step=3): return [(i,f(2*math.pi*i/n)) for i in range(0,n+1,step)]
sin,cos=math.sin,math.cos; T_=lambda i:0
IDL=(.30,-.06,.80); IDR=(-.30,-.06,.80)
# the football kick: plant beside the ball, hip first, then the knee whips through
KICKB=reach2(dict(n=46,tf=T_,
 hipsY=[(0,0),(10,-32),(14,-34),(19,8),(22,26),(28,34),(36,16),(45,0)], chestY=[(0,0),(11,26),(15,24),(20,-10),(26,-26),(36,-8),(45,0)], hipsP=[(0,0),(10,8),(18,-4),(24,-12),(34,2),(45,0)], spineP=[(0,0),(12,6),(20,4),(26,14),(36,6),(45,0)], chestR=[(0,0),(14,-8),(22,-12),(34,0)], headP=[(0,0),(12,12),(22,12),(32,0)],
 hx=[(0,0),(12,.06),(24,.08),(38,.02),(45,0)], hy=[(0,0),(8,-.02),(18,-.14),(26,-.24),(38,-.20),(45,0)], hz=[(0,0),(10,-.06),(18,-.07),(24,.0),(34,-.05),(45,0)],
 Ly=[(0,0),(2,0),(9,-.22),(36,-.22),(43,0)], Lz=[(0,0),(2,0),(5,.10),(9,0),(23,0),(27,.0),(39,.05),(43,0)], Lx=[(0,0),(9,.03),(38,.03),(45,0)], Lyaw=[(0,0),(9,-6),(38,-6),(45,0)], Lp=[(0,0),(22,0),(26,12),(31,0)],
 Ry=[(0,0),(8,.16),(14,.46),(17,.18),(20,-.34),(24,-.66),(28,-.66),(37,-.10),(43,0)], Rz=[(0,0),(8,.03),(14,.34),(17,.15),(20,.10),(24,.42),(28,.50),(36,.06),(41,0)], Rx=[(0,0),(14,-.05),(20,.03),(26,.16),(36,0)], Rp=[(0,0),(8,30),(14,95),(18,50),(20,18),(25,-20),(33,-14),(40,0)], Ryaw=[(0,0),(14,-20),(20,-24),(28,0)],
 LH=[(0,IDL),(12,(.42,-.34,1.26)),(16,(.44,-.28,1.28)),(22,(.50,.12,1.06)),(30,(.48,.20,.98)),(45,IDL)], RH=[(0,IDR),(12,(-.46,.20,1.04)),(20,(-.44,-.10,1.10)),(27,(-.36,-.38,1.18)),(45,IDR)]))
# the jump shot
SHOOT=reach2(dict(n=46,tf=T_,
 hipsP=[(0,0),(10,16),(18,-4),(24,-2),(34,12),(45,0)], spineP=[(0,0),(10,12),(19,-6),(34,10),(45,0)], hz=[(0,0),(10,-.19),(15,-.02),(20,.22),(23,.27),(27,.18),(32,-.16),(38,-.10),(45,0)], hy=[(0,0),(10,.07),(20,-.03),(33,.04),(45,0)],
 Lz=[(0,0),(13,0),(16,.05),(21,.26),(24,.28),(28,.14),(31,0)], Rz=[(0,0),(13,0),(16,.05),(21,.28),(24,.30),(28,.14),(31,0)], Lp=[(0,0),(12,6),(16,42),(24,50),(29,16),(31,0)], Rp=[(0,0),(12,6),(16,42),(24,50),(29,16),(31,0)], Ly=[(0,-.03),(45,-.03)], Ry=[(0,.04),(45,.04)],
 LH=[(0,(.14,-.30,1.02)),(10,(.14,-.30,.98)),(16,(.13,-.24,1.56)),(20,(.14,-.24,1.72)),(24,(.20,-.28,1.64)),(33,(.26,-.20,1.1)),(45,(.14,-.30,1.02))], RH=[(0,(-.14,-.28,1.02)),(10,(-.14,-.28,.98)),(16,(-.10,-.16,1.58)),(20,(-.07,-.30,1.80)),(25,(-.05,-.44,1.66)),(33,(-.22,-.28,1.1)),(45,(-.14,-.28,1.02))]))
# dance one: a bouncing side step with the arms thrown up in turn. Four beats.
n1=56
DANCE=reach2(dict(n=n1+1,tf=T_, hx=cyc(n1,lambda a:.11*sin(a),4), hz=cyc(n1,lambda a:-.055-.045*cos(4*a),2), hipsR=cyc(n1,lambda a:9*sin(a),4), chestR=cyc(n1,lambda a:-14*sin(a),4), hipsY=cyc(n1,lambda a:16*sin(a+.5),4), chestY=cyc(n1,lambda a:-24*sin(a+.5),4), chestP=cyc(n1,lambda a:5+5*cos(4*a),2), headP=cyc(n1,lambda a:5*cos(4*a+.6),2),
 Lx=cyc(n1,lambda a:.05+.05*sin(a)), Rx=cyc(n1,lambda a:-.05+.05*sin(a)), Lz=cyc(n1,lambda a:.11*max(0,-sin(a))**2,2), Rz=cyc(n1,lambda a:.11*max(0,sin(a))**2,2), Lp=cyc(n1,lambda a:26*max(0,-sin(a)),2), Rp=cyc(n1,lambda a:26*max(0,sin(a)),2),
 LH=cyc(n1,lambda a:(.40+.06*cos(2*a),-.20,1.34+.44*sin(a)),2), RH=cyc(n1,lambda a:(-.40-.06*cos(2*a),-.20,1.34-.44*sin(a)),2), LE=[(0,(.9,.1,-.35))], RE=[(0,(-.9,.1,-.35))]))
# dance two: slow and proud, hands turning at the sides, as in a folk dance
n2=84
FOLK=reach2(dict(n=n2+1,tf=T_, hx=cyc(n2,lambda a:.07*sin(a),4), hz=cyc(n2,lambda a:-.05+.03*cos(2*a),3), hipsR=cyc(n2,lambda a:7*sin(a),4), chestR=cyc(n2,lambda a:-9*sin(a),4), chestY=cyc(n2,lambda a:22*sin(a),4), headY=cyc(n2,lambda a:-16*sin(a),4), hipsP=[(0,-3)], 
 Ly=cyc(n2,lambda a:-.10*max(0,sin(a)),3), Ry=cyc(n2,lambda a:-.10*max(0,-sin(a)),3), Lz=cyc(n2,lambda a:.10*max(0,sin(a))**3,3), Rz=cyc(n2,lambda a:.10*max(0,-sin(a))**3,3), Lp=cyc(n2,lambda a:16*max(0,sin(a)),3), Rp=cyc(n2,lambda a:16*max(0,-sin(a)),3),
 LH=cyc(n2,lambda a:(.44+.07*cos(3*a),-.14-.10*sin(3*a),1.34+.24*sin(a)),2), RH=cyc(n2,lambda a:(-.44-.07*cos(3*a),-.14-.10*sin(3*a),1.34-.24*sin(a)),2), LE=[(0,(.6,.2,-.7))], RE=[(0,(-.6,.2,-.7))]))
SIT=dict(hz=[(0,-.235)],hy=[(0,.10)],Ly=[(0,-.24)],Ry=[(0,-.22)],Lx=[(0,.02)],Rx=[(0,-.02)])
n3=48
TYPE=reach2(dict(n=n3+1,tf=T_,**SIT,hipsP=[(0,6)],spineP=cyc(n3,lambda a:6+1.5*sin(a),6),chestP=[(0,5)],headP=cyc(n3,lambda a:-4+3*sin(a),6),headY=cyc(n3,lambda a:5*sin(2*a),4),
 LH=cyc(n3,lambda a:(.115+.035*sin(2*a),-.42,1.085+.022*sin(9*a)),1),RH=cyc(n3,lambda a:(-.115+.035*sin(2*a+1),-.42,1.085+.022*cos(8*a)),1)))
n4=90
READ=reach2(dict(n=n4+1,tf=T_,**SIT,spineP=[(0,4)],headP=cyc(n4,lambda a:13+2*sin(a),6),headY=cyc(n4,lambda a:9*sin(2*a),4),LH=cyc(n4,lambda a:(.15,-.33,1.21+.006*sin(a)),6),RH=[(0,(-.15,-.33,1.21)),(56,(-.15,-.33,1.21)),(64,(-.02,-.30,1.29)),(70,(.08,-.30,1.24)),(78,(-.08,-.3,1.20)),(90,(-.15,-.33,1.21))]))
PHOTO=reach2(dict(n=61,tf=T_,hipsY=[(0,-10)],hz=cyc(60,lambda a:-.07+.012*sin(a),6),spineP=[(0,8)],headP=[(0,2)],hx=cyc(60,lambda a:.03*sin(a),6),Ly=[(0,-.16)],Ry=[(0,.10)],Rp=[(0,6)],LH=[(0,(.10,-.31,1.47))],RH=cyc(60,lambda a:(-.10,-.30,1.49+.01*max(0,sin(a))),4),LE=[(0,(.7,.1,-.8))],RE=[(0,(-.7,.1,-.8))]))
n5=70
THINK=reach2(dict(n=n5+1,tf=T_,hx=cyc(n5,lambda a:.03*sin(a),5),hipsR=[(0,3)],headY=cyc(n5,lambda a:12*sin(a),5),headP=cyc(n5,lambda a:-6+3*cos(a),5),headR=[(0,6)],hz=[(0,-.015)],LH=[(0,(-.10,-.24,1.02))],RH=cyc(n5,lambda a:(-.055,-.235,1.30+.012*sin(3*a)),3),LE=[(0,(.9,.2,-.5))],RE=[(0,(-.5,-.3,-.9))]))
CLAP=reach2(dict(n=25,tf=T_,hz=cyc(24,lambda a:-.03-.03*cos(2*a),2),chestP=cyc(24,lambda a:3+3*cos(2*a),2),headP=[(0,-5)],LH=cyc(24,lambda a:(.055+.085*(1-cos(2*a)),-.34,1.26),1),RH=cyc(24,lambda a:(-.055-.085*(1-cos(2*a)),-.34,1.26),1)))
POINT=reach2(dict(n=61,tf=T_,hipsY=[(0,0),(8,-8),(14,12),(48,12),(60,0)],chestY=[(0,0),(8,-12),(14,16),(48,16),(60,0)],hx=[(0,0),(14,.05),(48,.05),(60,0)],hz=[(0,0),(8,-.05),(14,-.02),(50,-.02),(60,0)],Ry=[(0,0),(8,0),(14,-.10),(50,-.10),(58,0)],Rz=[(0,0),(8,0),(11,.05),(14,0),(50,0),(54,.04),(58,0)],RH=[(0,IDR),(8,(-.30,.02,1.16)),(14,(-.20,-.60,1.38)),(22,(-.20,-.57,1.36)),(48,(-.20,-.58,1.37)),(60,IDR)],RE=[(0,(-.7,.3,-.7))]))
n6=40
DRIVE=reach2(dict(n=n6+1,tf=T_,**SIT,headP=[(0,-4)],chestR=cyc(n6,lambda a:5*sin(a),4),LH=cyc(n6,lambda a:(.14,-.40,1.10+.05*sin(a)),3),RH=cyc(n6,lambda a:(-.14,-.40,1.10-.05*sin(a)),3)))
for k_,v_ in dict(kickball=KICKB,shoot=SHOOT,dance=DANCE,folk=FOLK,type=TYPE,read=READ,photo=PHOTO,think=THINK,clap=CLAP,point=POINT,drive=DRIVE).items(): CRAFT[k_]=('General','Idle_A',v_)
