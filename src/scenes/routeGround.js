import { bend, ROUTES } from '../logic/routes.js';

// 원래 타일의 풀·돌·길 무늬를 그대로 사용한다. 전장 로딩 때 한 번만 지면을 굽혀 두고
// 매 프레임에는 일반 배경 스프라이트 한 장만 그린다. 성문과 원경은 그대로 둔다.
export function routeGround(sc,key) {
  const id=sc.stage.id;
  if (!ROUTES[id] || sc.duelIn) return key;
  const source=sc.textures.get(key).getSourceImage();
  if (!source?.width) return key;
  const name='three-roads-'+key+'-'+id;
  if (sc.textures.exists(name)) return name;
  const w=sc.phone?960:1280, h=w*9/16, k=w/1280;
  const tex=sc.textures.createCanvas(name,w,h);
  if (!tex) return key;
  const ctx=tex.getContext(), sy=source.height/720, sx=source.width/w;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(source,0,0,w,h);
  const src=[244,321,438,562,637];
  for (let x=120*k;x<1150*k;x+=2) {
    const offsets=[0,...[0,1,2].map(i=>bend(id,i,x/k)),0];
    if (!offsets.some(y=>Math.abs(y)>.4)) continue;
    const dest=src.map((y,i)=>Math.round(k*(y+offsets[i])));
    for (let i=0;i<4;i++) {
      ctx.drawImage(source,x*sx,src[i]*sy,2*sx,(src[i+1]-src[i])*sy,
        x,dest[i],2,dest[i+1]-dest[i]);
    }
  }
  tex.refresh();
  sc.events.once('shutdown',()=>sc.textures.remove(name));
  return name;
}
