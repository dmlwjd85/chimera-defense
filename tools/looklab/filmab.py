# filmab.py <stage> <look|-> <시작초> <길이초> <out.mp4>
import sys,subprocess; from base import *
st,look,t0,ln,out=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS); pg=open_fight(b,st,(f'&look={look}' if look!='-' else ''),t0)
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    T=time.time(); n=int(ln*30)
    for k in range(n): ph=pg.evaluate("window.__run(2,true)"); ff.stdin.write(pg.screenshot(type='jpeg',quality=93))
    ff.stdin.close(); ff.wait(); print(out,n,'장',round(time.time()-T),'초',ph,pg.errs[:2],flush=True); b.close()
