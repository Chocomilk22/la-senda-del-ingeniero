import numpy as np, cv2, importlib.util, sys
N=2017
H=np.fromfile('g3.f32',np.float32).reshape(N,N)-30
X,Y=np.meshgrid(np.arange(N)-1008.0, np.arange(N)-1008.0)
spec=importlib.util.spec_from_file_location('g','gen2.py')
# reutilizamos perlin/fbm sin ejecutar todo el script
src=open('gen2.py').read(); ns={}
exec(src.split('def sm(')[0].replace('N=2017','N=2017'),ns)
fbm=ns['fbm']
def sm(d,a,b):
    t=np.clip((d-a)/(b-a),0,1); return t*t*(3-2*t)
valley=np.load('mask_valley.npy'); lake=np.load('mask_lake.npy')
gy,gx=np.gradient(H); slope=np.hypot(gx,gy)
# bosque: colinas NO + manchas en faldas
d=np.hypot((X+260)/1.2,Y+200)
forest=sm(-d,-300,-170)*0.9 + 0.55*sm(fbm(X/180,Y/180,4,201),0.25,0.6)*sm(H,8,25)*valley
forest=np.clip(forest*(1-sm(slope,0.9,1.3)),0,1)
forest*= (1-sm(np.hypot(X+5,Y+10),-1,0)*0) ; forest*=sm(np.hypot(X+5,Y+10),80,160)   # claro en el inicio
# orilla: franja junto al lago
shore=np.clip(sm(-np.abs(H-0.6),-2.2,-0.4)*sm(lake,0.0,0.15)+sm(lake,0.3,0.6),0,1)
# flores de pradera: manchas en zona baja y llana
flowers=sm(fbm(X/70+9,Y/70+4,4,202),0.15,0.55)*(1-forest)*(1-shore)*(1-sm(slope,0.25,0.45))*sm(-H,-30,-12)*valley
img=np.dstack([flowers,shore,forest,np.ones_like(H)])  # BGRA -> R=bosque G=orilla B=flores
cv2.imwrite('/home/claude/ue5wt/ue5/data_valle_biomas_v1.png',(np.clip(img,0,1)*255).astype(np.uint8))
prev=np.dstack([flowers*0.2,0.25+0.6*shore,0.2+0.5*(1-forest)])  # vista
cv2.imwrite('/tmp/bio.jpg',cv2.resize((np.dstack([flowers,shore,forest])*255).astype(np.uint8),(800,800)))
print('ok', forest.mean(), shore.mean(), flowers.mean())
