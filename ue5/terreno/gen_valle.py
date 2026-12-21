import numpy as np
N=2017
X,Y=np.meshgrid(np.arange(N)-1008.0, np.arange(N)-1008.0)
def perlin(x,y,seed):
    r=np.random.default_rng(seed); G=r.standard_normal((256,256,2)); G/=np.linalg.norm(G,axis=2,keepdims=True)
    xi=np.floor(x).astype(int); yi=np.floor(y).astype(int); xf=x-xi; yf=y-yi
    def g(ix,iy,dx,dy):
        v=G[iy&255,ix&255]; return v[...,0]*dx+v[...,1]*dy
    f=lambda t:t*t*t*(t*(t*6-15)+10)
    u=f(xf); v=f(yf)
    n00=g(xi,yi,xf,yf); n10=g(xi+1,yi,xf-1,yf); n01=g(xi,yi+1,xf,yf-1); n11=g(xi+1,yi+1,xf-1,yf-1)
    return (n00*(1-u)+n10*u)*(1-v)+(n01*(1-u)+n11*u)*v
def fbm(x,y,oct,seed,lac=2.0,gain=0.5):
    s=0;a=1;t=0
    for i in range(oct): s+=a*perlin(x,y,seed+i); t+=a; x=x*lac+7.3; y=y*lac+3.1; a*=gain
    return s/t*1.8
def ridged(x,y,oct,seed):
    s=0;w=1;a=1;t=0
    for i in range(oct):
        n=1-np.abs(perlin(x,y,seed+i)*1.6); n=np.clip(n,0,1)**2; n*=w; w=np.clip(n*1.6,0,1)
        s+=n*a; t+=a; x=x*2.03+5.1; y=y*2.03+1.7; a*=0.52
    return s/t
def sm(d,a,b):
    t=np.clip((d-a)/(b-a),0,1); return t*t*(3-2*t)
# deformación de dominio
wx=X+90*fbm(X/700,Y/700,4,10); wy=Y+90*fbm(X/700+3,Y/700+9,4,20)
# montañas
M = 250*ridged(wx/900,wy/900,7,30)
M = M*0.85 + 30*fbm(X/300,Y/300,5,40)
# valle: elipse irregular 1150x860 m (semiejes 575x430), con bahías
E=np.hypot(wx/575, wy/430) + 0.18*fbm(X/260,Y/260,4,50)
valley = 1-sm(E,0.78,1.12)          # 1 dentro
floor_ = 3*fbm(X/220,Y/220,5,60) + 9*sm(E,0.35,0.85)  # sube hacia las faldas
# bosque NO: colinas
d=np.hypot((X+260)/1.2,Y+200); floor_ += 26*np.exp(-(d/220)**2)*(0.75+0.5*fbm(X/120,Y/120,4,70))
# Altos NE: lomas rocosas
d=np.hypot(X-300,(Y-250)/1.15); alt=np.exp(-(d/190)**2); floor_ += alt*(55+60*ridged(X/250,Y/250,5,80))
# Llanos S: terraza del templo
d=np.hypot((X+60)/1.4,Y-310); pl=sm(-d,-170,-70)*0.9
# lago
d=np.hypot((X-170)/1.25,(Y+150)/0.9) + 18*fbm(X/90,Y/90,3,90); lake=sm(-d,-115,-60)
H = M*(1-valley) + floor_*valley
H = H*(1-pl) + (16+0.5*fbm(X/60,Y/60,3,95))*pl
H = H*(1-lake) + (-7+2*fbm(X/50,Y/50,3,96))*lake
d=np.hypot(X-200,Y+165); isl=sm(-d,-16,-7)*lake; H=H*(1-isl)+(2.2+0.6*fbm(X/8,Y/8,3,97))*isl
d=np.hypot(X+5,Y+10); s0=sm(-d,-70,-25); H=H*(1-s0)+(1.0+0.3*fbm(X/30,Y/30,3,98))*s0
lk=np.load('mask_lake.npy') if False else lake
H=np.where(lake<0.05,np.maximum(H,1.2),H)
print('min %.1f max %.1f' % (H.min(),H.max()))
np.save('mask_valley.npy',valley.astype(np.float32)); np.save('mask_lake.npy',lake.astype(np.float32))
(H+30).astype(np.float32).tofile('g0.f32')
