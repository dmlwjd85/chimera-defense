// 뼈대에 붙은 둥근 덩어리(부드럽게 이어짐)를 평행 투영으로 깎아 보는 렌더러. sculpt.py가 부름.
// 덩어리마다 자기 뼈 좌표에서 거리 계산 → 뼈가 돌아도 모양·길이가 늘거나 줄지 않음.
#include <math.h>
#include <string.h>
#include <stdlib.h>
#define MAXP 128
typedef struct { int type, bone, group; float k; float c[3]; float R[9]; float a[6]; } Prim; // type 0 둥근 원뿔(x축 0~L, r1, r2, 납작 sy, sz) 1 타원체(rx,ry,rz)
typedef struct { const float*s,*f,*b; int w,h; float g,ox,oy; } Relief; // 원화 자리의 거리 s, 앞면 f, 뒷면 b
static Relief REL[24];
void set_relief(int i,const float*s,const float*f,const float*b,int w,int h,float g,float ox,float oy){ Relief r={s,f,b,w,h,g,ox,oy}; REL[i]=r; }
static inline float bil(const float*a,int w,int h,float x,float y){ x=x<0?0:x>w-1.01f?w-1.01f:x; y=y<0?0:y>h-1.01f?h-1.01f:y; int i=(int)x,j=(int)y; float u=x-i,v=y-j; const float*p=a+j*w+i; return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v; }
static inline float len3(float x,float y,float z){return sqrtf(x*x+y*y+z*z);}
static inline void toLocal(const float*Mi,const Prim*p,const float*w,float*q){ // 세계 → 뼈 → 덩어리
  float b[3]; for(int i=0;i<3;i++) b[i]=Mi[i*4]*w[0]+Mi[i*4+1]*w[1]+Mi[i*4+2]*w[2]+Mi[i*4+3];
  float d[3]={b[0]-p->c[0],b[1]-p->c[1],b[2]-p->c[2]};
  for(int i=0;i<3;i++) q[i]=p->R[i*3]*d[0]+p->R[i*3+1]*d[1]+p->R[i*3+2]*d[2];
}
static inline float sd(const Prim*p,const float*q){
  if(p->type==2){ const Relief*r=&REL[(int)p->a[0]]; float x=(q[0]+r->ox)*r->g,y=(r->oy-q[1])*r->g; float s=bil(r->s,r->w,r->h,x,y); if(s>4) return s*.8f; float f=q[2]-bil(r->f,r->w,r->h,x,y),b=bil(r->b,r->w,r->h,x,y)-q[2]; return fmaxf(s,fmaxf(f,b)*.55f); }
  if(p->type==1){ float x=q[0]/p->a[0],y=q[1]/p->a[1],z=q[2]/p->a[2]; float k0=len3(x,y,z); if(k0<1e-4f) return -fminf(p->a[0],fminf(p->a[1],p->a[2]));
    float k1=len3(x/p->a[0],y/p->a[1],z/p->a[2]); return k0*(k0-1)/k1; }
  float L=p->a[0],r1=p->a[1],r2=p->a[2],sy=p->a[3],sz=p->a[4]; float m=fminf(1,fminf(sy,sz));
  float y=len3(q[1]/sy,q[2]/sz,0),x=q[0],b=(r1-r2)/L; if(b>.999f)b=.999f; if(b<-.999f)b=-.999f;
  float a=sqrtf(1-b*b),kq=-b*y+a*x; // 원뿔 옆면을 따라 잰 값
  if(kq<0) return (len3(x,y,0)-r1)*m;
  if(kq>a*L) return (len3(x-L,y,0)-r2)*m;
  return (y*a+x*b-r1)*m;
}
static inline float smin(float a,float b,float k){ if(k<=0) return a<b?a:b; float h=k-fabsf(a-b); if(h<0)h=0; h/=k; return (a<b?a:b)-h*h*k*.25f; }
typedef struct { int n; int id[MAXP]; } List;
static float map(const Prim*P,const List*L,const float*Mi,const float*w,int ng,float kg,float*gd,float*pd){
  float g[32]; for(int i=0;i<ng;i++) g[i]=1e6f;
  for(int j=0;j<L->n;j++){ int i=L->id[j]; const Prim*p=&P[i]; float q[3]; toLocal(Mi+12*p->bone,p,w,q); float d=sd(p,q); if(pd)pd[j]=d; g[p->group]=g[p->group]>1e5f?d:smin(g[p->group],d,p->k); }
  float d=1e6f; for(int i=0;i<ng;i++){ if(gd)gd[i]=g[i]; d=d>1e5f?g[i]:smin(d,g[i],kg); } return d;
}
// cam: 오른쪽·위·보는 쪽(카메라를 향함) 단위벡터 9개. 화면 (px,py) → 세계 = R*sx + U*sy + F*depth
void render(const Prim*P,int np,const float*Mi,const float*M,int nb,int ng,float kg,const float*cam,float x0,float y0,float step,int W,int H,
            float*depth,int*group,int*prim,float*nrm,float*loc,float*wt){
  const float*Rx=cam,*U=cam+3,*F=cam+6; float bx[MAXP],by[MAXP],bz[MAXP],br[MAXP];
  for(int i=0;i<np;i++){ const Prim*p=&P[i]; float o[3]={0,0,0}; float r; if(p->type==2){ r=p->a[1]; o[0]=p->a[2];o[1]=p->a[3];o[2]=p->a[4]; } else if(p->type==0){ o[0]=p->a[0]*.5f; r=p->a[0]*.5f+fmaxf(p->a[1],p->a[2])*fmaxf(1,fmaxf(p->a[3],p->a[4])); } else r=fmaxf(p->a[0],fmaxf(p->a[1],p->a[2]));
    float b[3]; for(int k=0;k<3;k++) b[k]=p->c[k]+p->R[k]*o[0]+p->R[3+k]*o[1]+p->R[6+k]*o[2];
    const float*m=M+12*p->bone; float w[3]; for(int k=0;k<3;k++) w[k]=m[k*4]*b[0]+m[k*4+1]*b[1]+m[k*4+2]*b[2]+m[k*4+3];
    bx[i]=w[0]*Rx[0]+w[1]*Rx[1]+w[2]*Rx[2]; by[i]=w[0]*U[0]+w[1]*U[1]+w[2]*U[2]; bz[i]=w[0]*F[0]+w[1]*F[1]+w[2]*F[2]; br[i]=r; }
  const int T=8;
  #pragma omp parallel for schedule(dynamic,2)
  for(int ty=0;ty<H;ty+=T) for(int tx=0;tx<W;tx+=T){
    List L; L.n=0; float cx=x0+(tx+T*.5f)*step, cy=y0-(ty+T*.5f)*step, hr=T*.71f*step; float zt=-1e6f,zb=1e6f;
    for(int i=0;i<np;i++){ float dx=bx[i]-cx,dy=by[i]-cy; float rr=br[i]+hr+P[i].k*.5f+kg*.5f+.5f; if(dx*dx+dy*dy<rr*rr){ L.id[L.n++]=i; zt=fmaxf(zt,bz[i]+br[i]+2); zb=fminf(zb,bz[i]-br[i]-2);} }
    for(int y=ty;y<ty+T&&y<H;y++) for(int x=tx;x<tx+T&&x<W;x++){
      int o=y*W+x; depth[o]=-1e6f; group[o]=-1; prim[o]=-1; if(!L.n) continue;
      float sx=x0+(x+.5f)*step, sy=y0-(y+.5f)*step, z=zt; float w[3]; int hit=0;
      for(int s=0;s<90;s++){ for(int k=0;k<3;k++) w[k]=Rx[k]*sx+U[k]*sy+F[k]*z; float d=map(P,&L,Mi,w,ng,kg,0,0); if(d<.03f){hit=1;break;} z-=d*.85f; if(z<zb) break; }
      if(!hit) continue; depth[o]=z; float gd[32],pd[MAXP]; map(P,&L,Mi,w,ng,kg,gd,pd);
      int bg=0; for(int g=1;g<ng;g++) if(gd[g]<gd[bg]) bg=g; group[o]=bg;
      int bp=-1; for(int j=0;j<L.n;j++) if(P[L.id[j]].group==bg&&(bp<0||pd[j]<pd[bp])) bp=j; prim[o]=L.id[bp];
      const float e=.15f; const float K[4][3]={{1,-1,-1},{-1,-1,1},{-1,1,-1},{1,1,1}}; float n[3]={0,0,0};
      for(int i=0;i<4;i++){ float v[3]={w[0]+e*K[i][0],w[1]+e*K[i][1],w[2]+e*K[i][2]}; float d=map(P,&L,Mi,v,ng,kg,0,0); for(int k=0;k<3;k++) n[k]+=K[i][k]*d; }
      float l=len3(n[0],n[1],n[2])+1e-9f; for(int k=0;k<3;k++) nrm[o*3+k]=n[k]/l;
      // 뼈마다 되돌린 자리(칠하는 데 씀): 가까운 덩어리들의 뼈로 섞은 무게
      float ws[32]; memset(ws,0,sizeof ws); float tot=0; for(int j=0;j<L.n;j++) if(P[L.id[j]].group==bg){ float q=expf(-(pd[j]-pd[bp])*.7f); ws[P[L.id[j]].bone]+=q; tot+=q; }
      for(int b=0;b<nb;b++) wt[o*nb+b]=ws[b]/tot; for(int k=0;k<3;k++) loc[o*3+k]=w[k];
    }
  }
}
