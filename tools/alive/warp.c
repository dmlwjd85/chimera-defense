// 겹(layer)마다 그물(칸 모서리)을 옮겨 8배 원화를 새 자리에 다시 그림. 색 번호를 섞지 않고 그대로 가져옴.
#include <math.h>
#include <stdint.h>
static inline float mn(float a,float b){return a<b?a:b;} static inline float mx(float a,float b){return a>b?a:b;}
// src: 원화 색 번호(-1 비움) [sh][sw], 칸당 S 화소. V: 그물 꼭짓점의 새 자리(출력 화소) [(gh+1)][(gw+1)][2]. use: 이 겹에 그릴 칸 [gh][gw]
void layer(const int8_t*src,int sw,int gw,int gh,int S,const float*V,const uint8_t*use,int id,int8_t*out,int8_t*lay,int16_t*ou,int16_t*ov,int ow,int oh){
  for(int j=0;j<gh;j++)for(int i=0;i<gw;i++){ if(!use[j*gw+i])continue;
    const float*a=V+2*(j*(gw+1)+i),*b=a+2,*c=V+2*((j+1)*(gw+1)+i),*d=c+2;
    for(int t=0;t<2;t++){ const float*p=t?d:a,*q=t?c:b,*r=t?b:c; // 삼각형 두 개
      float x0=p[0],y0=p[1],ax=q[0]-x0,ay=q[1]-y0,bx=r[0]-x0,by=r[1]-y0,D=ax*by-ay*bx; if(fabsf(D)<1e-4f)continue; D=1/D;
      int X0=(int)floorf(mn(x0,mn(q[0],r[0]))),X1=(int)ceilf(mx(x0,mx(q[0],r[0]))),Y0=(int)floorf(mn(y0,mn(q[1],r[1]))),Y1=(int)ceilf(mx(y0,mx(q[1],r[1])));
      if(X0<0)X0=0; if(Y0<0)Y0=0; if(X1>ow)X1=ow; if(Y1>oh)Y1=oh;
      for(int y=Y0;y<Y1;y++)for(int x=X0;x<X1;x++){ float dx=x+.5f-x0,dy=y+.5f-y0,u=(dx*by-dy*bx)*D,v=(ax*dy-ay*dx)*D; if(u<-1e-3f||v<-1e-3f||u+v>1.001f)continue;
        float su=t?1-u:u,sv=t?1-v:v; int sx=(int)((i+su)*S),sy=(int)((j+sv)*S); if(sx>=(i+1)*S)sx=(i+1)*S-1; if(sy>=(j+1)*S)sy=(j+1)*S-1; if(sx<0||sy<0)continue;
        int8_t k=src[sy*sw+sx]; if(k<0)continue; int o=y*ow+x; out[o]=k; lay[o]=(int8_t)id; ou[o]=(int16_t)sx; ov[o]=(int16_t)sy; } } } }
// 칸마다 표 세기: 가장 많은 색(먹색은 조금 더), 채운 넓이, 겹, 원화 자리
void vote(const int8_t*out,const int8_t*lay,const int16_t*ou,const int16_t*ov,int gw,int gh,int S,int np,float ink,const int8_t*prev,float hold,int8_t*cell,float*fill,int8_t*cl,float*cu,float*cv,int32_t*cs,float*cf){
  int ow=gw*S; for(int j=0;j<gh;j++)for(int i=0;i<gw;i++){ float c[32]={0}; int L[16]={0},n=0;
    for(int y=0;y<S;y++)for(int x=0;x<S;x++){ int o=(j*S+y)*ow+i*S+x; if(out[o]<0)continue; c[(int)out[o]]+=1; L[(int)lay[o]]++; n++; }
    int g=j*gw+i; fill[g]=(float)n/(S*S); cs[g]=-1; cf[g]=0; if(!n){cell[g]=-1;cl[g]=-1;continue;} { int o=(j*S+S/2)*ow+i*S+S/2; if(out[o]>=0){ int a=ou[o]/S,b2=ov[o]/S,l=lay[o],q=0; for(int y=0;y<S;y++)for(int x=0;x<S;x++){ int p=(j*S+y)*ow+i*S+x; if(out[p]>=0&&lay[p]==l&&ou[p]/S==a&&ov[p]/S==b2)q++; } cs[g]=b2*4096+a; cf[g]=(float)q/n; } } c[0]*=ink; int b=0; for(int k=1;k<np;k++)if(c[k]>c[b])b=k;
    if(prev&&prev[g]>=0&&c[(int)prev[g]]>hold*c[b])b=prev[g]; cell[g]=(int8_t)b; int l=0; for(int k=1;k<16;k++)if(L[k]>L[l])l=k; cl[g]=(int8_t)l;
    float su=0,sv=0; int m=0; for(int y=0;y<S;y++)for(int x=0;x<S;x++){ int o=(j*S+y)*ow+i*S+x; if(out[o]<0||lay[o]!=l)continue; su+=ou[o]; sv+=ov[o]; m++; } cu[g]=su/m; cv[g]=sv/m; } }
