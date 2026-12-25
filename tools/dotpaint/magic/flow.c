// 마법 이펙트 엔진(흐르는 불·연기·빛): gcc -O3 -march=native -ffast-math -shared -fPIC flow.c -o flow.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define I(x,y) ((y)*W+(x))
static inline float cl(float v,float a,float b){return v<a?a:v>b?b:v;}
static inline float bil(const float*s,int W,int H,float x,float y){x=cl(x,0,W-1.001f);y=cl(y,0,H-1.001f);int i=(int)x,j=(int)y;float u=x-i,v=y-j;const float*p=s+I(i,j);return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[W]*(1-u)+p[W+1]*u)*v;}
static inline float cub(float a,float b,float c,float d,float t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
static float bic(const float*s,int W,int H,float x,float y){ if(x<1||y<1||x>W-3||y>H-3)return bil(s,W,H,x,y);int i=(int)x,j=(int)y;float u=x-i,v=y-j,r[4],lo=1e9,hi=-1e9;for(int k=0;k<4;k++){const float*p=s+I(i-1,j-1+k);r[k]=cub(p[0],p[1],p[2],p[3],u);if(k==1||k==2){lo=fminf(lo,fminf(p[1],p[2]));hi=fmaxf(hi,fmaxf(p[1],p[2]));}}return cl(cub(r[0],r[1],r[2],r[3],v),lo,hi);}
// 압력 풀기 + 소용돌이 살리기 + 스스로 흐름. t = 임시 칸 4*W*H, wall: 0 사방 열림 1 바닥 막힘
void flow(float*u,float*v,float*t,int W,int H,float dt,float conf,int it,int wall,float drag){
  int N=W*H;float*w=t,*p=t+N,*d=t+2*N,*q=t+3*N;for(int i=0;i<N;i++){float a=u[i],b=v[i];if(!(a>-14.f&&a<14.f))a=a>0?14.f:-14.f;if(!(b>-14.f&&b<14.f))b=b>0?14.f:-14.f;u[i]=a;v[i]=b;}
  for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++)w[I(x,y)]=.5f*(v[I(x+1,y)]-v[I(x-1,y)]-u[I(x,y+1)]+u[I(x,y-1)]);
  for(int y=2;y<H-2;y++)for(int x=2;x<W-2;x++){float gx=.5f*(fabsf(w[I(x+1,y)])-fabsf(w[I(x-1,y)])),gy=.5f*(fabsf(w[I(x,y+1)])-fabsf(w[I(x,y-1)])),m=sqrtf(gx*gx+gy*gy)+1e-5f;gx/=m;gy/=m;float c=w[I(x,y)]*conf*dt;u[I(x,y)]+=gy*c;v[I(x,y)]-=gx*c;}
  memset(p,0,N*4);
  if(wall)for(int x=0;x<W;x++){v[I(x,H-1)]=0;v[I(x,H-2)]=fminf(0,v[I(x,H-2)]);}
  for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++)d[I(x,y)]=.5f*(u[I(x+1,y)]-u[I(x-1,y)]+v[I(x,y+1)]-v[I(x,y-1)]);
  for(int k=0;k<it;k++)for(int c=0;c<2;c++)for(int y=1;y<H-1;y++)for(int x=1+((y+c)&1);x<W-1;x+=2){int i=I(x,y);float s=(p[i-1]+p[i+1]+p[i-W]+(wall&&y==H-2?p[i]:p[i+W])-d[i])*.25f;p[i]+=1.75f*(s-p[i]);}
  for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){int i=I(x,y);u[i]-=.5f*(p[i+1]-p[i-1]);v[i]-=.5f*(p[i+W]-p[i-W]);}
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=I(x,y);float X=x-dt*u[i],Y=y-dt*v[i];d[i]=bil(u,W,H,X,Y)*drag;q[i]=bil(v,W,H,X,Y)*drag;}
  memcpy(u,d,N*4);memcpy(v,q,N*4);
}
// 색(진하기)을 흐름에 실어 옮김: 흐름 칸은 s배 성김
void carry(float*o,const float*a,int W,int H,const float*u,const float*v,int Wu,int Hu,float dt,float keep,float sub){
  float kx=(float)Wu/W,ky=(float)Hu/H;for(int y=0;y<H;y++)for(int x=0;x<W;x++){float a1=bil(u,Wu,Hu,(x+.5f)*kx-.5f,(y+.5f)*ky-.5f)/kx,b1=bil(v,Wu,Hu,(x+.5f)*kx-.5f,(y+.5f)*ky-.5f)/ky,mx=x-.5f*dt*a1,my=y-.5f*dt*b1;a1=bil(u,Wu,Hu,(mx+.5f)*kx-.5f,(my+.5f)*ky-.5f)/kx;b1=bil(v,Wu,Hu,(mx+.5f)*kx-.5f,(my+.5f)*ky-.5f)/ky;float r=bic(a,W,H,x-dt*a1,y-dt*b1)*keep-sub;o[I(x,y)]=r>0?r:0;}
}
void sample(const float*s,int W,int H,const float*x,const float*y,float*o,int n){for(int i=0;i<n;i++)o[i]=bil(s,W,H,x[i],y[i]);}
// 빛 알갱이: 가우스 점 / 굵기 있는 줄
void dots(float*b,int W,int H,const float*x,const float*y,const float*r,const float*a,int n){for(int k=0;k<n;k++){if(a[k]<=0)continue;float R=r[k]*2.6f+1;int x0=fmaxf(0,x[k]-R),x1=fminf(W-1,x[k]+R),y0=fmaxf(0,y[k]-R),y1=fminf(H-1,y[k]+R);float g=.5f/(r[k]*r[k]+1e-4f);for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){float dx=i+.5f-x[k],dy=j+.5f-y[k];b[I(i,j)]+=a[k]*expf(-(dx*dx+dy*dy)*g);}}}
void lines(float*b,int W,int H,const float*xa,const float*ya,const float*xb,const float*yb,const float*r,const float*a,int n){for(int k=0;k<n;k++){if(a[k]<=0)continue;float R=r[k]*2.6f+1,dx=xb[k]-xa[k],dy=yb[k]-ya[k],L=dx*dx+dy*dy+1e-6f,g=.5f/(r[k]*r[k]+1e-4f);int x0=fmaxf(0,fminf(xa[k],xb[k])-R),x1=fminf(W-1,fmaxf(xa[k],xb[k])+R),y0=fmaxf(0,fminf(ya[k],yb[k])-R),y1=fminf(H-1,fmaxf(ya[k],yb[k])+R);for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){float px=i+.5f-xa[k],py=j+.5f-ya[k],t=cl((px*dx+py*dy)/L,0,1);px-=t*dx;py-=t*dy;float q=(px*px+py*py)*g;if(q<8)b[I(i,j)]+=a[k]*expf(-q);}}}
void linesmax(float*b,int W,int H,const float*xa,const float*ya,const float*xb,const float*yb,const float*r,const float*a,int n){for(int k=0;k<n;k++){if(a[k]<=0)continue;float R=r[k]*2.6f+1,dx=xb[k]-xa[k],dy=yb[k]-ya[k],L=dx*dx+dy*dy+1e-6f,g=.5f/(r[k]*r[k]+1e-4f);int x0=fmaxf(0,fminf(xa[k],xb[k])-R),x1=fminf(W-1,fmaxf(xa[k],xb[k])+R),y0=fmaxf(0,fminf(ya[k],yb[k])-R),y1=fminf(H-1,fmaxf(ya[k],yb[k])+R);for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){float px=i+.5f-xa[k],py=j+.5f-ya[k],t=cl((px*dx+py*dy)/L,0,1);px-=t*dx;py-=t*dy;float q=(px*px+py*py)*g;if(q<8){float e=a[k]*expf(-q);if(e>b[I(i,j)])b[I(i,j)]=e;}}}}
// 3차 얼룩(시간까지 이어짐)
static inline unsigned hs(int x,int y,int z,unsigned s){unsigned h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline float vn(float x,float y,float z,int pz,unsigned s){int i=floorf(x),j=floorf(y),k=floorf(z);float u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);float r=0;for(int c=0;c<8;c++){int a=c&1,b=(c>>1)&1,d=c>>2,kk=k+d;if(pz)kk=((kk%pz)+pz)%pz;r+=(a?u:1-u)*(b?v:1-v)*(d?w:1-w)*((hs(i+a,j+b,kk,s)&0xffff)/65535.f);}return r;}
void fbm(float*o,const float*X,const float*Y,const float*Z,int n,int pz,int oct,float gain,unsigned s){for(int i=0;i<n;i++){float r=0,a=1,t=0,f=1,z=Z[i];for(int k=0;k<oct;k++){r+=a*vn(X[i]*f+k*17.3f,Y[i]*f-k*9.1f,z*(k?2:1),pz*(k?2:1),s+k*31);t+=a;a*=gain;f*=2.03f;}o[i]=r/t;}}
