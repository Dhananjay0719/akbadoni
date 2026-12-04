# Generates the tileable material textures used on the site (run once; output is committed as images).
import numpy as np, os, sys
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
OUT=sys.argv[1]
rng=np.random.default_rng(7)
def g(a,s): return ndi.gaussian_filter(a,s,mode='wrap')
def norm(a): a=a-a.min(); return a/a.max()
def std(a): return (a-a.mean())/a.std()
def fbm(n,scales,seed):
    r=np.random.default_rng(seed); out=np.zeros((n,n))
    for s,w in scales: out+=w*std(g(r.standard_normal((n,n)),s))
    return std(out)
def save(arr,name,**kw):
    im=Image.fromarray((np.clip(arr,0,1)*255+.5).astype(np.uint8)); p=os.path.join(OUT,name); im.save(p,**kw); print(name,im.size,os.path.getsize(p)//1024,'KB')

# 1. film grain (transparent)
n=220; a=std(g(rng.standard_normal((n,n)),0.6)); alpha=np.clip(np.abs(a)*0.055,0,.16)
lum=(a>0).astype(float); rgba=np.dstack([lum,lum*.98,lum*.93,alpha]); save(rgba,'grain.webp',quality=60,method=6,alpha_quality=55)

# 2. laid paper
n=640
base=np.array([0.982,0.968,0.938])
m=fbm(n,[(60,1),(24,.6),(8,.35)],3)
fib=np.zeros((n,n)); r=np.random.default_rng(11)
for _ in range(1500):
    x,y=r.uniform(0,n,2); th=r.normal(0,0.9); L=int(r.uniform(6,26)); c=r.normal(0,.05)
    for k in range(L):
        fib[int(y)%n,int(x)%n]+=r.choice([-1,1])*.5; x+=np.cos(th); y+=np.sin(th); th+=c
fib=g(fib,.7)
yy,xx=np.mgrid[0:n,0:n]
laid=np.sin(2*np.pi*yy/5.0)*.35
tooth=std(g(r.standard_normal((n,n)),.8))
v=m*.0050+std(fib)*.0095+tooth*.0085+laid*.0075
img=base*(1+v)[...,None]
save(img,'paper.webp',quality=86,method=6)

# 3. oxblood leather (cells + pores + wrinkles, lit from the upper left)
n=896; r=np.random.default_rng(5)
pts=r.uniform(0,n,(5200,2))
# relax a little for even grain
tile=np.concatenate([pts+np.array([dx,dy]) for dx in(-n,0,n) for dy in(-n,0,n)])
tree=cKDTree(tile)
yy,xx=np.mgrid[0:n,0:n]
wx=xx+6*fbm(n,[(14,1)],21); wy=yy+6*fbm(n,[(14,1)],22)
d,_=tree.query(np.dstack([wx,wy]).reshape(-1,2),k=2,workers=-1)
d1=d[:,0].reshape(n,n); d2=d[:,1].reshape(n,n)
crease=np.clip((d2-d1)/4.2,0,1)           # 0 on cell borders
cell=1-np.clip(d1/8.5,0,1)**2
h=np.sqrt(crease)*.9+cell*.35+fbm(n,[(40,1),(90,1)],31)*.10+std(g(r.standard_normal((n,n)),.9))*.035
h=g(h,.85)
gy,gx=np.gradient(h)
k=3.0; nz=1/np.sqrt(1+(k*gx)**2+(k*gy)**2); nx=-k*gx*nz; ny=-k*gy*nz
L=np.array([-.50,-.62,.60]); L=L/np.linalg.norm(L)
diff=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1)
H=L+np.array([0,0,1]); H/=np.linalg.norm(H)
spec=np.clip(nx*H[0]+ny*H[1]+nz*H[2],0,1)**34
mott=fbm(n,[(70,1),(28,.5)],41)
col=np.array([0.300,0.078,0.088])
img=col*(0.42+0.86*diff)[...,None]*(1+mott*.055)[...,None]
img=img*(0.70+0.30*np.sqrt(crease))[...,None]
img+=spec[...,None]*np.array([.135,.085,.080])
save(img,'leather.webp',quality=74,method=6)

# 4. combed marbling (endpaper)
W,Hh=900,1200
yy,xx=np.mgrid[0:Hh,0:W].astype(float)
def noise2(sx,sy,seed,wrap=True):
    q=np.random.default_rng(seed).standard_normal((Hh,W)); return std(ndi.gaussian_filter(q,(sy,sx),mode='wrap'))
u=xx+26*noise2(60,60,1)+9*noise2(22,22,2)
v=yy+46*noise2(70,70,3)+12*noise2(24,24,4)
# comb strokes: alternate up/down displacement every 64px, then fine waves
v=v+58*np.sin(2*np.pi*u/64)*np.exp(-((np.sin(np.pi*u/64)))**2*.4)
u=u+10*np.sin(2*np.pi*v/150)
t=(v/34+0.9*noise2(46,46,6))
f=t-np.floor(t); band=np.floor(t).astype(int)
pal=np.array([[.36,.08,.09],[.93,.87,.74],[.10,.17,.14],[.80,.64,.34],[.50,.14,.13],[.96,.92,.82],[.16,.25,.21],[.28,.06,.07]])
seq=np.array([0,1,2,0,3,4,5,6,0,7,3,2])
c0=pal[seq[band%len(seq)]]; c1=pal[seq[(band+1)%len(seq)]]
edge=np.clip((f-.93)/.07,0,1)[...,None]
img=c0*(1-edge)+c1*edge
vein=np.exp(-((f-.5)/.035)**2)*(0.5+0.5*np.tanh(noise2(30,30,9)))
img=img*(1-vein[...,None]*.35)+np.array([.86,.72,.44])*vein[...,None]*.35
img=np.dstack([ndi.gaussian_filter(img[...,i],.7) for i in range(3)])
img*=(1+.03*noise2(1,1,12)+.04*noise2(40,40,13))[...,None]
save(img,'marble.webp',quality=70,method=6)
