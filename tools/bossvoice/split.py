import subprocess, re, sys
def segs(f, noise=-38, d=0.4):
    out = subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af',f'silencedetect=noise={noise}dB:d={d}','-f','null','-'],capture_output=True,text=True).stderr
    dur = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    cuts = []; t = 0
    for s, e in zip(st, en + [dur]):
        if s - t > 0.25: cuts.append((t, s))
        t = e
    if dur - t > 0.25: cuts.append((t, dur))
    return dur, cuts
for f in sys.argv[1:]:
    print(f, segs(f))
