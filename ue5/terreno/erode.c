// Erosión hidráulica por gotas (Mei/Beyer simplificado). Uso: erode in.f32 out.f32 N droplets seed
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static int N; static float *H;
static inline float hAt(float x,float y,float*gx,float*gy){int ix=(int)x,iy=(int)y;float fx=x-ix,fy=y-iy;
 float a=H[iy*N+ix],b=H[iy*N+ix+1],c=H[(iy+1)*N+ix],d=H[(iy+1)*N+ix+1];
 *gx=(b-a)*(1-fy)+(d-c)*fy;*gy=(c-a)*(1-fx)+(d-b)*fx;return a*(1-fx)*(1-fy)+b*fx*(1-fy)+c*(1-fx)*fy+d*fx*fy;}
static unsigned s=1;static inline float rnd(){s=s*1664525u+1013904223u;return (s>>8)/16777216.f;}
int main(int c,char**v){N=atoi(v[3]);long D=atol(v[4]);s=atoi(v[5]);H=malloc(sizeof(float)*N*N);FILE*f=fopen(v[1],"rb");fread(H,4,N*N,f);fclose(f);
 const float inertia=.06f,cap=5.f,minCap=.0005f,dep=.25f,ero=.25f,evap=.012f,grav=9.f;const int R=3,life=70;
 // pesos de radio de erosión
 int nw=0;int ox[64],oy[64];float ww[64],ws=0;for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++){float d=sqrtf(x*x+y*y);if(d<=R){ox[nw]=x;oy[nw]=y;ww[nw]=R-d;ws+=R-d;nw++;}}for(int i=0;i<nw;i++)ww[i]/=ws;
 for(long k=0;k<D;k++){float x=rnd()*(N-2*R-2)+R+1,y=rnd()*(N-2*R-2)+R+1,dx=0,dy=0,sp=1,w=1,sed=0;
  for(int l=0;l<life;l++){int ix=(int)x,iy=(int)y;float fx=x-ix,fy=y-iy,gx,gy;float h=hAt(x,y,&gx,&gy);
   dx=dx*inertia-gx*(1-inertia);dy=dy*inertia-gy*(1-inertia);float len=sqrtf(dx*dx+dy*dy);if(len<1e-6f)break;dx/=len;dy/=len;
   float nx=x+dx,ny=y+dy;if(nx<R+1||ny<R+1||nx>=N-R-2||ny>=N-R-2)break;float g2x,g2y;float nh=hAt(nx,ny,&g2x,&g2y),dh=nh-h;
   float C=fmaxf(-dh*sp*w*cap,minCap);
   if(sed>C||dh>0){float a=dh>0?fminf(dh,sed):(sed-C)*dep;sed-=a;
     H[iy*N+ix]+=a*(1-fx)*(1-fy);H[iy*N+ix+1]+=a*fx*(1-fy);H[(iy+1)*N+ix]+=a*(1-fx)*fy;H[(iy+1)*N+ix+1]+=a*fx*fy;}
   else{float a=fminf((C-sed)*ero,-dh);for(int i=0;i<nw;i++){int j=(iy+oy[i])*N+ix+ox[i];float e=a*ww[i];if(H[j]<e)e=H[j];H[j]-=e;sed+=e;}}
   sp=sqrtf(fmaxf(sp*sp+dh*grav,0));w*=(1-evap);x=nx;y=ny;}
  {int ix=(int)x,iy=(int)y;if(ix>0&&iy>0&&ix<N-1&&iy<N-1){H[iy*N+ix]+=sed;}}}
 f=fopen(v[2],"wb");fwrite(H,4,N*N,f);fclose(f);return 0;}
