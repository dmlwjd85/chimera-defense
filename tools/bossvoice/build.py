import subprocess
CUT = {
 'overlord': [(0, 9.46), (10.75, 13.77), (15.01, 19.85)],
 'boar':     [(0, 4.44), (5.06, 9.77), (10.53, 14.30)],
 'witch':    [(0, 4.86), (5.22, 9.66), (10.65, 14.60)],
 'miniboss': [(0, 2.13), (2.95, 5.03), (5.84, 9.57)],
 'bat':      [(0, 3.69), (4.35, 7.03), (7.74, 12.08)],
 'shadow':   [(0, 6.09), (6.77, 9.41), (11.2, 16.89)],
 'bone':     [(0, 4.35), (4.78, 7.22), (7.9, 12.27)],
 'frost':    [(0, 5.6), (5.7, 9.6), (9.9, 15.4)],
 'lich':     [(0, 4.39), (4.75, 8.10), (8.77, 12.86)],
 'lava':     [(0, 4.14), (5.55, 10.17), (11.06, 15.78)],
 'knight':   [(0, 5.14), (5.97, 9.46), (10.34, 16.04)],
 'gate':     [(0, 2.74), (3.30, 6.46), (7.51, 10.75)],
 'mole':     [(0, 3.77), (4.0, 6.58), (7.28, 10.78)],
}
FX = {
 'overlord': 'asetrate=24000*0.9,aresample=24000,atempo=1.5,aecho=0.8:0.7:70|140:0.28|0.16',
 'boar':     'asetrate=24000*0.95,aresample=24000,atempo=1.4',
 'witch':    'atempo=1.35,aecho=0.8:0.6:45:0.18',
 'miniboss': 'atempo=1.2',
 'bat':      'atempo=1.2',
 'shadow':   'atempo=1.2,aecho=0.8:0.6:60:0.22',
 'bone':     'atempo=1.2',
 'frost':    'atempo=1.2,aecho=0.8:0.7:80|160:0.3|0.18',
 'lich':     'atempo=1.2',
 'lava':     'asetrate=24000*0.9,aresample=24000,atempo=1.3,aecho=0.8:0.7:60:0.2',
 'knight':   'atempo=1.2,aecho=0.8:0.6:50:0.15',
 'gate':     'asetrate=24000*0.96,aresample=24000,atempo=1.25,chorus=0.7:0.9:40|55:0.5|0.4:0.25|0.3:2|1.5',
 'mole':     'atempo=1.2',
}
import sys
ONLY = [a for a in sys.argv[1:] if not a.startswith('--')]
NAME = ['enter', 'ult', 'down']
CUT_T = {
 'mole':   [(0, 2.55), (2.6, 4.6), (4.72, 6.91)],
 'gate':   [(0, 2.05), (2.63, 4.69), (5.37, 8.44)],
 'knight': [(0, 2.04), (2.56, 4.63), (5.15, 8.06)],
 'lava':   [(0, 4.3), (4.84, 8.67), (9.82, 15.19)],
 'lich':   [(0, 3.86), (3.95, 6.05), (6.54, 9.82)],
 'frost':  [(15.5, 19.4), (19.4, 22.8), (22.9, 27.06)],
 'bone':   [(0, 3.6), (3.95, 6.3), (6.4, 9.66)],
 'shadow': [(0, 3.6), (4.1, 6.3), (7.0, 9.63)],
 'bat':    [(0, 3.22), (3.3, 5.55), (5.6, 8.54)],
 'miniboss': [(0, 2.25), (2.35, 3.8), (4.0, 5.66)],
 'boar':   [(0, 3.1), (3.2, 6.2), (6.5, 9.35)],
 'witch':  [(0, 3.5), (5.2, 7.6), (7.7, 10.13)],
 'overlord': [(0, 5.0), (5.3, 10.1), (10.2, 14.93)],
}
TAUNT = '--taunt' in sys.argv
if TAUNT:
    CUT = CUT_T; NAME = ['t1', 't2', 't3']
for b, cuts in CUT.items():
    if ONLY and b not in ONLY: continue
    for (s, e), n in zip(cuts, NAME):
        sil = "silenceremove=stop_periods=-1:stop_duration=0.2:stop_threshold=-55dB," if b in ("shadow",) else "silenceremove=stop_periods=-1:stop_duration=0.12:stop_threshold=-42dB,"
        af = f"atrim={s}:{e},asetpts=PTS-STARTPTS,{sil}{FX[b]},afade=t=in:d=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.08,areverse,apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5:LRA=11"
        for ext, codec in (('mp3', ['-c:a', 'libmp3lame', '-b:a', '64k']), ('ogg', ['-c:a', 'libvorbis', '-q:a', '3'])):
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', (f'tt_{b}.wav' if TAUNT else f'boss_{b}_take1.wav'), '-af', af, '-ar', '24000', '-ac', '1', *codec, f'out/vo_{b}_{n}.{ext}'], check=True)
