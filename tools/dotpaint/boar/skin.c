// 부위 겉면(자리마다 깊이가 있는 그물)을 자세대로 옮긴 뒤 4배로 찍어 봄. puppet.py가 부름
#include <math.h>
// 꼭짓점 xyz(화면 칸×ss, z는 보는 쪽 +), uv(원화 칸). 그림 자리(u,v)와 덮인 곳(z)을 냄. mask(원화 8배)가 0인 곳은 비움
void skin(int nt,const int*tri,const float*xyz,const float*uv,int W,int H,const unsigned char*mask,int mw,int mh,float up,float pad,float*zb,float*ub,float*vb){
  for(int t=0;t<nt;t++){ const int*q=tri+3*t; const float*a=xyz+3*q[0],*b=xyz+3*q[1],*c=xyz+3*q[2]; const float*ua=uv+2*q[0],*u2=uv+2*q[1],*uc=uv+2*q[2];
    float d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); if(fabsf(d)<1e-6f) continue; float id=1/d;
    int x0=(int)floorf(fminf(a[0],fminf(b[0],c[0]))),x1=(int)ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=(int)floorf(fminf(a[1],fminf(b[1],c[1]))),y1=(int)ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
    if(x0<0)x0=0; if(y0<0)y0=0; if(x1>W-1)x1=W-1; if(y1>H-1)y1=H-1;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){ float px=x+.5f,py=y+.5f; float l0=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))*id,l1=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))*id,l2=1-l0-l1;
      if(l0<-1e-4f||l1<-1e-4f||l2<-1e-4f) continue; float z=l0*a[2]+l1*b[2]+l2*c[2]; int o=y*W+x; if(z<=zb[o]) continue;
      float u=l0*ua[0]+l1*u2[0]+l2*uc[0],v=l0*ua[1]+l1*u2[1]+l2*uc[1]; int mx=(int)((u+pad)*up),my=(int)((v+pad)*up); if(mx<0||my<0||mx>=mw||my>=mh||!mask[my*mw+mx]) continue;
      zb[o]=z; ub[o]=u; vb[o]=v; } }
}
