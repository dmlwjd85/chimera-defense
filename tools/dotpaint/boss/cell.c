// 한 칸(ss×ss 표본)에서 가장 많은 색과 부위를 셈. rig.py·puppet.py가 부름
#include <string.h>
void cellmode(int H,int W,int ss,const short*col,const short*grp,const long*prev,int nc,int nl,int*cov,int*top,int*best,int*mx,int*cp){
  int hc[256],hl[64]; const int ww=W*ss;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){ int o=y*W+x,c=0; memset(hc,0,nc*sizeof(int)); memset(hl,0,nl*sizeof(int));
    for(int j=0;j<ss;j++){ const short*a=col+(y*ss+j)*ww+x*ss,*b=grp+(y*ss+j)*ww+x*ss; for(int i=0;i<ss;i++){ if(a[i]>=0){c++;hc[a[i]]++;} if(b[i]>=0)hl[b[i]]++; } }
    int m=0,t=0; if(c){ for(int k=1;k<nc;k++)if(hc[k]>hc[m])m=k; for(int k=1;k<nl;k++)if(hl[k]>hl[t])t=k; }
    cov[o]=c; best[o]=m; top[o]=t; mx[o]=c?hc[m]:0; cp[o]=prev&&prev[o]>=0&&prev[o]<nc&&c?hc[prev[o]]:0; }
}
