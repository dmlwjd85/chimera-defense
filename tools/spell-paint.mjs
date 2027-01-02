// 브라우저의 2D 캔버스에서 투명 도트 스프라이트 시트를 굽는다. 런타임은 완성된 프레임만 교체한다.
// 예: document.body.append(paintSpell('meteor')). 각 칸 320×256, 6열 5행, 발밑 기준점 (160,185).
export function paintSpell(id) {
  const W=320,H=256, sheet=document.createElement('canvas');
  sheet.width=W*6;sheet.height=H*5;
  const ctx=sheet.getContext('2d'),temp=document.createElement('canvas');
  temp.width=W;temp.height=H;
  const g=temp.getContext('2d'), pi=Math.PI, {sin,cos,exp,abs,sqrt,pow,max,min}=Math;
  let seed=635401;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const field=Float32Array.from({length:65536},()=>rnd()*2-1);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    const p=(i&255)+((j&255)<<8),q=(p+256)&65535;
    return (1-b)*(field[p]*(1-a)+field[(p+1)&65535]*a)+b*(field[q]*(1-a)+field[(q+1)&65535]*a);
  }
  const clamp=x=>max(0,min(1,x));
  const bell=x=>exp(-x*x);
  const fb=(x,y)=>noise(x,y)*.59+noise(2.23*x,2.23*y)*.28+noise(4.6*x,4.6*y)*.13;
  function glow(x,y,w,h,ink,power=1) {
    if(power<.01||w<1||h<1)return;
    g.save();g.translate(x,y);g.scale(w,h);
    const gr=g.createRadialGradient(0,0,0,0,0,1);
    gr.addColorStop(0,ink);gr.addColorStop(.34,ink+'99');gr.addColorStop(1,ink+'00');
    g.globalAlpha*=clamp(power);g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();
  }
  function line(path,ink,width=1,alpha=1){
    if(width<.12||alpha<=0||!path.length)return;
    g.save();g.lineWidth=width;g.strokeStyle=ink;g.globalAlpha*=clamp(alpha);
    g.beginPath();g.moveTo(...path[0]);for(const a of path.slice(1))g.lineTo(...a);
    g.stroke();g.restore();
  }
  function blob(x,y,s,spin,ink,edge) {
    g.save();g.translate(x,y);g.rotate(spin);
    g.beginPath();
    for(let i=0;i<8;i++){
      const r=s*(.62+.51*rnd());g.lineTo(r*cos(i*.785),r*sin(i*.785)*.88);
    }
    g.closePath();g.fillStyle=ink;g.fill();g.lineWidth=max(1,s*.12);g.strokeStyle=edge;g.stroke();
    g.restore();
  }
  const tones=[
    [35,20,45],[76,36,45],[145,41,35],[225,50,19],[255,100,13],[255,181,30],
    [255,224,80],[255,251,168],[255,255,249],
  ];
  function meteor(t) {
    const a=(t-10)/19,b=clamp(t/10), p=b*b*.52+b*.48;
    const X=160-181*(1-p),Y=185-223*(1-p),m=clamp(a);
    const fleck=clamp((1-a)*1.45);
    glow(160,188,99,22,'#ff6820',.22+p*.58-m*.7);
    glow(X,Y,88,83,'#ff4210',fleck*.7);
    if(a>=0){
      glow(X,174,157,68,'#ff8918',1-m);
      // 충돌점에서 바깥으로 뻗은 바위 틈
      for(let k=0;k<14;k++){
        const q=(k-7)/7;
        const fracture=[];
        for(let j=0;j<=10;j++)fracture.push([160+q*j*13*clamp(a*8)+rnd()*9,186+j*(1.6+sin(5*k)*2)+rnd()*4]);
        line(fracture,'#260e26',3.7);line(fracture,'#ff8327',1.6,1-m);
      }
    }
    // 연기와 불을 같은 난류장으로 이동시킨다. 불꽃은 속도 방향으로, 폭발은 지면의 양쪽으로 흐른다.
    const buf=g.getImageData(0,0,W,H),px=buf.data;
    for(let y=0;y<234;y++)for(let x=0;x<320;x++){
      const dx=x-X,dy=y-Y,along=-(dx*.63+dy*.78),cross=dx*.78-dy*.63;
      const n=fb((x-7*t)*.066,(y-9*t)*.06), n2=fb(x*.033+6,y*.038+t*.23);
      const l=max(0,along);
      let heat=1.18-Math.hypot(max(0,-along)/29,cross/(27+l*.075))-l/248+n*(.31+l*.0027)+n2*.29;
      if(a>0) {
        const D=(abs(dx)+.1), h=184-y;
        const fire=fb(x*.075+n2*.4,(y+7*t)*.045);
        const shell=.25+.75*sin(pi*min(1,a*1.65));
        const plume=1.18-h/(150*shell)-D/(70*shell)+fire*.72+n2*.5;
        const wing=1.08-abs(h-D*.42-6)/(38+a*22)-D/183+fire*.46+n2*.49;
        const ridge=1.1-abs(h+5)/23-D/175+fire*.54;
        const rim=1-abs(Math.hypot(dx,h*.93)-126*sqrt(a))/(35+19*m)+n2*.82;
        const mass=max(plume,wing,ridge,rim*.93-.18)-m*.77;
        heat=max(heat-6*a, mass-max(0,Math.hypot(dx,h)-43-370*a)/28-max(0,-h-7)/14);
      }
      if(heat<=-.1)continue;
      const ix=(x+y*W)*4,v=min(8,Math.floor(clamp(heat+.04)*8.6)),rgb=tones[v];
      const alpha=clamp((heat+.1)*3.2)*(.58+.42*clamp(heat*3));
      px[ix]=rgb[0];px[ix+1]=rgb[1];px[ix+2]=rgb[2];px[ix+3]=Math.round(255*alpha);
    }
    g.putImageData(buf,0,0);
    if(t<11) {
      // 용암이 흐르는 돌 표면과 백열하는 앞 모서리
      seed=12343;
      for(let k=0;k<36;k++){
        const r=sqrt(rnd())*22,angle=rnd()*6.28+t*.09;
        const x=X+r*cos(angle)-4,y=Y+r*sin(angle)-6;
        if(x-X+y-Y>11)continue;
        blob(x,y,3+rnd()*7,angle,'#432031','#ed5119');
      }
      glow(X+9,Y+11,27,24,'#fff594',.91);
    }
    if(a>=0)glow(X,180,125,86,'#fffdc1',bell((a-.082)*10));
    for(let i=0;i<156;i++){
      seed=3987+i*5821;
      const d=rnd(),e=rnd(),f=rnd(),sig=rnd()<.5?-1:1;
      if(a<0){
        const u=d*182,w=(e-.5)*(70+u*.52);
        const x=X-.63*u+w*.78,y=Y-.78*u-w*.63;
        line([[x,y],[x+f*10,y+12*f]],i%4?'#ffe46d':'#ff6731',.7+e,.85);
      }else{
        const vx=sig*(41+d*166),vy=32+e*267,lag=clamp(a*1.42-.16*f);
        const x=160+vx*lag,y=185-vy*lag+221*lag*lag;
        if(y>213||lag<=0)continue;
        if(i%6===0)blob(x,y,2+6*f,t*.3+f,'#3e2130','#fa7123');
        else line([[x-vx*.052,y+(vy-442*lag)*.052],[x,y]],i%3?'#ffb62b':'#fff5ac',.7+f*1.6);
      }
    }
  }
  function thunder(t){
    const a=clamp((t-3)/25),power=t<4?.08*t:t<7?1:t<10?.45:t<13?1:pow(1-a,1.5);
    const col=['#28265c','#313175','#524bb2','#8c79ed','#aebffc'];
    glow(154,65,137,65,'#5856eb',.8*power);
    // 말려 올라간 먹구름 아래를 전광으로 역광 처리
    const buf=g.getImageData(0,0,W,124),px=buf.data;
    for(let y=0;y<114;y++)for(let x=0;x<W;x++){
      const n=fb(x*.044+t*.05,y*.06+t*.066);
      const e=1-Math.hypot((x-151)/108,(y-53)/36)+n*.63;
      if(e<0)continue;
      const k=(x+y*W)*4;
      const v=max(0,min(4,Math.floor(1+fb(x*.022,y*.058+t*.07)*3+(y-50)*.064+power*bell((x-151)/35)*2)));
      const c=parseInt(col[v].slice(1),16);
      px[k]=c>>16;px[k+1]=(c>>8)&255;px[k+2]=c&255;px[k+3]=clamp(e*6)*(1-a)*233;
    }
    g.putImageData(buf,0,0);
    glow(150,65,90,45,'#8bc6ff',power);glow(163,182,140,41,'#5741ff',power);
    glow(164,176,81,50,'#8ce7ff',power);
    function bolt(x,y,X,Y,w,life,depth=0) {
      let path=[[x,y],[X,Y]];
      for(let i=0;i<(depth?4:5);i++){
        const p=[];
        for(let j=0;j+1<path.length;j++){
          const [x,y]=path[j],[u,v]=path[j+1],k=(rnd()-.5)*.83;
          p.push([x,y],[(x+u)/2+(y-v)*k,(y+v)/2+(u-x)*k]);
        }
        path=p.concat([path.at(-1)]);
      }
      const visible=path.slice(0,1+Math.ceil(life*(path.length-1)));
      g.lineJoin='round';
      line(visible,'#6b31f6',w*6,.29);
      line(visible,'#4647ff',w*3,.62);
      line(visible,'#78dfff',w*1.7,.92);
      line(visible,'#f6ffff',w);
      if(!depth)for(let i=0;i<8;i++){
        const j=2+Math.floor(rnd()*(visible.length-3));
        if(!visible[j])continue;
        const [u,v]=visible[j],d=(i%2?-1:1);
        bolt(u,v,u+d*(11+rnd()*65),v+rnd()*49,w*(.11+.24*rnd()),life,1);
      }
    }
    seed=1107757+Math.floor(t/2)*111;
    if(t>1 && t<19) {
      bolt(137,44,160,184,1+power*4.5,clamp((t-1)/3));
      if(t>4)bolt(193,63,160,182,power*2,1);
    }
    if(t>=4){
      for(let j=0;j<8;j++){
        const q=(j%2?-1:1);
        bolt(160,183,160+q*(39+rnd()*101),170+rnd()*34,1.6*(1-a),1,1);
      }
      for(let j=0;j<54;j++){
        seed=7811+j*233;
        const q=(rnd()>.5?-1:1),v=q*(40+rnd()*168),h=30+rnd()*240;
        const m=max(0,(t-4)/20-rnd()*.24),x=160+v*m,y=183-h*m+180*m*m;
        if(y>207||!m)continue;
        if(j%5)line([[x-v*.07,y+(h-360*m)*.07],[x,y]],j%3?'#77e3ff':'#fafffe',1+1.3*rnd());
        else blob(x,y,2+rnd()*4,t*.27,'#26204c','#aca6ff');
      }
      glow(160,180,80,48,'#efffff',power*.87);
    }
  }
  function thorn(t) {
    const a=clamp((t-3)/10), rise=1-(1-a)**3;
    glow(160,184,125,35,'#4dff74',.75);
    glow(160,132,94,105,'#5ffc87',.32*rise);
    function leaf(x,y,angle,n,warm) {
      if(n<.1)return;
      g.save();g.translate(x,y);g.rotate(angle);g.scale(n,n);
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(6,-9,12,-5,19,-8);g.quadraticCurveTo(13,5,0,0);
      g.fillStyle=warm?'#d5ef56':'#19885c';g.fill();g.strokeStyle='#153931';g.lineWidth=1.45;g.stroke();
      line([[1,0],[8,-2],[17,-7]],warm?'#ffffba':'#93e55b',1.45);
      g.restore();
    }
    for(let j=0;j<7;j++){
      const side=j%2?-1:1, height=76+(j%3)*28+(j===3?20:0);
      const span=j<4?1.5:.78;
      const k=clamp((t-2-j*.48)/10), length=1-(1-k)**2.8;
      const path=[];
      for(let u=0;u<length;u+=.022) {
        const i=u*5.4+j*3.8+t*.033;
        const x=160+side*(10+27*u+28*sin(i)*span+10*j%4);
        const y=193-height*u-12*sin(i*.63)*u;
        path.push([x,y]);
      }
      g.lineJoin='round';g.lineCap='round';
      for(const [color,weight,offset] of [['#112532',1,0],['#263926',.84,0],['#65962f',.65,0],['#b7dc43',.26,-2],['#faffac',.09,-3]]) {
        for(let i=1;i<path.length;i++){
          const d=1-i/path.length;
          line([[path[i-1][0]+offset*d,path[i-1][1]],[path[i][0]+offset*d,path[i][1]]],color,(1.7+15*d**.65)*weight);
        }
      }
      for(let i=5;i<path.length;i+=5){
        const [x,y]=path[i],m=clamp((path.length-i)/7),sgn=(i+j)%2?1:-1;
        if((j+i)%3!==0)leaf(x,y,sgn<0?3.9+.25*sin(i):-.48+.2*cos(i),m*(.65+.47*rnd()),(j+i)%4===0);
        else{
          g.save();g.translate(x,y);g.scale(sgn*m,m);
          g.beginPath();g.moveTo(1,4);g.quadraticCurveTo(10,4,17,-15);g.quadraticCurveTo(10,-5,1,-6);
          g.fillStyle='#fff0aa';g.fill();g.strokeStyle='#54341c';g.lineWidth=1.8;g.stroke();g.restore();
        }
      }
    }
    for(let j=0;j<100;j++){
      seed=17+j*30881;
      const q=rnd()<.5?-1:1,vel=q*(23+rnd()*145),h=20+rnd()*182;
      const s=max(0,(t-3)/20-rnd()*.24),x=160+vel*s,y=183-h*s+151*s*s;
      if(j%4===0&&y<213&&s)blob(x,y,2+rnd()*7,t*.2,'#59382c','#301f27');
      if(j%4===1&&s&&y<203)leaf(x,y,rnd()*5+t*.18,.44+.5*rnd(),j%3);
      if(j%2 && s){
        const Y=179-h*s*.73;glow(x,Y,6,6,'#9cff57',.72);glow(x,Y,2,2,'#fdffba',1);
      }
    }
    glow(160,185,86,37,'#e9ff91',sin(pi*a));
  }
  for(let f=0;f<30;f++){
    seed=4576;g.clearRect(0,0,W,H);g.lineCap='round';g.lineJoin='round';
    ({meteor,chain:thunder,wall:thorn})[id](f);
    ctx.globalAlpha=clamp(f/2)*clamp((29-f)/8);
    ctx.drawImage(temp,(f%6)*W,Math.floor(f/6)*H);
  }
  return sheet;
}
