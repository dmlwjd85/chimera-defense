"""게임과 똑같은 그래픽 칩 코드(src/rig/alive/AliveGL.js)로 시안 영상을 뽑음
쓰는 법: python3 tools/alive/film.py <out.mp4> <열> <칸너비> <칸높이> "종,종" "동작:이름:반복,…" [이름표 json]"""
import base64, json, os, subprocess, sys
from playwright.sync_api import sync_playwright
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); out, co, W, H, ids, seq = sys.argv[1:7]; co, W, H = int(co), int(W), int(H); ids = ids.split(','); names = json.load(open(sys.argv[7])) if len(sys.argv) > 7 else {}
js = f'/tmp/alive_film_{os.getpid()}.js'; subprocess.run([R + '/node_modules/.bin/esbuild', R + '/src/rig/alive/AliveGL.js', '--bundle', '--format=iife', '--global-name=A', '--outfile=' + js, '--log-level=error'], check=True)
data = [json.load(open(f'{R}/public/data/alive/{n}.json')) for n in ids]; ro = -(-len(ids) // co); TOP = max(56, 56 + 500 - H); VW, VH = co * W, ro * H + TOP
html = '<body style="margin:0"><canvas id=v></canvas><script>' + open(js).read() + '</script><script>const D=' + json.dumps(data) + f',CO={co},W={W},H={H},VW={VW},VH={VH},TOP={TOP},NAMES=' + json.dumps([names.get(n, '') for n in ids], ensure_ascii=False) + ',SEQ=' + json.dumps([s.split(':') for s in seq.split(',')], ensure_ascii=False) + r""";
const g2=document.createElement('canvas'); g2.width=480; g2.height=480; const gl=g2.getContext('webgl',{preserveDrawingBuffer:true,premultipliedAlpha:false,antialias:false,alpha:true}), G=new A.AliveGL(gl), S=D.map(o=>G.add(o)), V=document.getElementById('v'); V.width=VW; V.height=VH; const c=V.getContext('2d',{alpha:false}); c.imageSmoothingEnabled=false;
const LOOP=['idle','walk','run'], cache=new Map(), OUT={f:null,w:480,h:480}, GY=H-34;
function pic(i,k){ const key=i+'/'+k; if(cache.has(key)) return cache.get(key); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.clearColor(0,0,0,0); gl.disable(gl.SCISSOR_TEST); gl.viewport(0,0,480,480); gl.clear(gl.COLOR_BUFFER_BIT); const R=Array.from(G.draw(S[i],k,OUT,0,0)); const b=document.createElement('canvas'); b.width=R[2]; b.height=R[3]; const x=b.getContext('2d'); x.imageSmoothingEnabled=false; x.setTransform(1,0,0,-1,0,480); x.drawImage(g2,0,0); const o={b,R}; cache.set(key,o); return o; }
const plan=[]; for(const [m,name,rep] of SEQ){ const T=D.map(o=>{ const q=o.clips[m]??o.clips.a2, tl=[]; q.d.forEach((d,i)=>{ let n=Math.max(1,Math.round(d*60)); if(i===q.hit) n+=Math.round((q.hold??0)*60); while(n--) tl.push(q.f+i); }); return {q,tl,h:q.hit==null?null:tl.indexOf(q.f+q.hit)}; }); const loop=LOOP.includes(m), N=loop?Math.max(...T.map(t=>t.tl.length))*rep:(Math.max(...T.map(t=>t.tl.length))+(m==='down'?40:24)); for(let r=0;r<(loop?1:+rep);r++) for(let k=0;k<N;k++) plan.push([T,k,name,loop,m]); }
window.total=plan.length;
function ring(x,k){ const r=12+k*18; c.strokeStyle='rgb(246,240,214)'; c.lineWidth=k>4?2:4; c.beginPath(); c.ellipse(x,GY,r,Math.max(2,r/5),0,0,7); c.stroke(); c.fillStyle='rgb(226,214,180)'; const s=Math.max(0,3-(k/3|0))*3; if(s) for(let j=0;j<6;j++){ const a=(j-2.5)*.5; c.fillRect(x+Math.sin(a)*r*1.1-s/2,GY-6-k*3.4*Math.cos(a)-s/2,s,s);} }
window.shot=(a,b)=>{ const o=[]; for(let z=a;z<Math.min(b,plan.length);z++){ const [T,k,name,loop,m]=plan[z]; c.fillStyle='#291a1f'; c.fillRect(0,0,VW,56); c.fillStyle='#fff'; c.font='bold 30px "Noto Sans CJK KR",sans-serif'; c.textAlign='center'; c.fillText(name,VW/2,39); c.fillStyle='rgb(168,203,206)'; c.fillRect(0,56,VW,TOP-56);
 Array.from({length:Math.ceil(D.length/CO)*CO},(_,i)=>{ const x0=i%CO*W, y0=(i/CO|0)*H+TOP; c.fillStyle='rgb(168,203,206)'; c.fillRect(x0,y0,W,H); c.fillStyle='rgb(112,146,94)'; c.fillRect(x0,y0+GY-40,W,5); c.fillStyle='rgb(134,170,108)'; c.fillRect(x0,y0+GY-35,W,H-GY+35); });      // 바탕을 먼저 다 깔고 캐릭터는 자르지 않음(높이 뛰면 윗칸 하늘까지)
 T.forEach((t,i)=>{ const d=D[i], x0=i%CO*W, y0=(i/CO|0)*H+TOP, kk=loop?k%t.tl.length:Math.min(k,t.tl.length-1), {b:im,R}=pic(i,t.tl[kk]); c.save(); c.translate(x0,y0);
  const ox=(W-d.w)/2+(loop?0:m==='down'||m==='fall'?34:m==='hit'||m==='stagger'?20:-28)|0, oy=GY-d.foot; const bx=ox+R[0], by=oy+R[1]; c.fillStyle='rgb(96,128,80)'; c.beginPath(); c.ellipse(bx+R[2]/2,GY,R[2]*.36,7,0,0,7); c.fill();
  if((m==='flip'||m==='rush')&&t.h!=null&&!loop&&kk<t.tl.length-1&&kk>8) for(const [g,al] of [[7,.22],[4,.4]]){ const p=pic(i,t.tl[Math.max(0,kk-g)]); if(Math.abs(p.R[0]-R[0])+Math.abs(p.R[1]-R[1])>4){ c.globalAlpha=al; c.drawImage(p.b,ox+p.R[0],oy+p.R[1]); } } c.globalAlpha=1; c.drawImage(im,bx,by);
  if(t.h!=null&&!loop&&k>=t.h&&k<t.h+18) ring(Math.min(W-12,bx+R[2]-20),(k-t.h)/2|0); if(NAMES[i]&&!window.nn){ c.font='bold 20px "Noto Sans CJK KR",sans-serif'; c.textAlign='left'; c.lineWidth=5; c.strokeStyle='#291a1f'; c.strokeText(NAMES[i],10,26); c.fillStyle='#ffe9b0'; c.fillText(NAMES[i],10,26);} c.restore(); });
 o.push(V.toDataURL('image/jpeg',.93).slice(23)); } return o; }</script>"""
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '27', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', out], stdin=subprocess.PIPE)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(); pg.on('pageerror', lambda e: print('ERR', e)); pg.set_content(html); n = pg.evaluate('total')
    for i in range(0, n, 24):
        for s in pg.evaluate(f'shot({i},{i + 24})'): ff.stdin.write(base64.b64decode(s))
    b.close()
ff.stdin.close(); ff.wait(); os.remove(js); print(out, VW, VH, round(n / 60, 1), '초')
