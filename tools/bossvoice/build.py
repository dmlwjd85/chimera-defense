import subprocess
CUT = {
 'overlord': [(0, 9.46), (10.75, 13.77), (15.01, 19.85)],
 'boar':     [(0, 4.44), (5.06, 9.77), (10.53, 14.30)],
 'witch':    [(0, 4.86), (5.22, 9.66), (10.65, 14.60)],
}
FX = {
 'overlord': 'asetrate=24000*0.9,aresample=24000,atempo=1.5,aecho=0.8:0.7:70|140:0.28|0.16',
 'boar':     'asetrate=24000*0.95,aresample=24000,atempo=1.4',
 'witch':    'atempo=1.35,aecho=0.8:0.6:45:0.18',
}
NAME = ['enter', 'ult', 'down']
for b, cuts in CUT.items():
    for (s, e), n in zip(cuts, NAME):
        af = f"atrim={s}:{e},asetpts=PTS-STARTPTS,silenceremove=stop_periods=-1:stop_duration=0.12:stop_threshold=-42dB,{FX[b]},afade=t=in:d=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.08,areverse,apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5:LRA=11"
        for ext, codec in (('mp3', ['-c:a', 'libmp3lame', '-b:a', '64k']), ('ogg', ['-c:a', 'libvorbis', '-q:a', '3'])):
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'boss_{b}_take1.wav', '-af', af, '-ar', '24000', '-ac', '1', *codec, f'out/vo_{b}_{n}.{ext}'], check=True)
