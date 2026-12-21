import numpy as np, cv2, sys
N=2017; H=np.fromfile(sys.argv[1],np.float32).reshape(N,N)-30
print('min %.1f max %.1f'%(H.min(),H.max()))
gy,gx=np.gradient(H); l=np.sqrt(gx**2+gy**2+1)
L=np.array([-.5,-.6,.62]);L/=np.linalg.norm(L)
sh=np.clip((-gx*L[0]-gy*L[1]+L[2])/l,0,1)
slope=np.sqrt(gx**2+gy**2)
col=np.clip(H/220,0,1)
g=np.dstack([0.25+0.3*col,0.45+0.2*col,0.22+0.4*col]); r=np.array([0.55,0.55,0.58])
img=np.where((slope>0.7)[...,None],r,g)*sh[...,None]
img[H<0.3]=[0.6,0.38,0.12]
cv2.imwrite(sys.argv[2],cv2.resize((img*255).astype(np.uint8),(1000,1000),interpolation=cv2.INTER_AREA))
