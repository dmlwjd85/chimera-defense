from PIL import Image, ImageDraw, ImageFont, ImageFilter
import subprocess, os
A = '/home/claude/chimera-defense/public/assets/'
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
B = {'boar': ('우람멧돼지', 'forest-1', 'enemy-boss_boar', '거칠고 허세 부리는 멧돼지 두목'),
     'witch': ('안개 늪의 마녀', 'stage-8', 'enemy-boss_witch', '히히 웃는 장난꾸러기 늪 마녀'),
     'overlord': ('굶주린 왕', 'stage-12', 'enemy-overlord', '낮고 느린 마계대왕(울림 넣음)')}
LINES = {'boar': ['꿀꿀! 아침이 안 오면, 밤은 우리 것이지!', '땅울림 돌진이다! 비켜라!', '꾸에엑… 덩굴이… 다 풀렸잖아…'],
         'witch': ['히히히… 내 솥에 넣을 재료가 제 발로 왔네?', '독안개야, 부글부글 피어올라라!', '어머… 내 솥이… 다 식어 버렸어…'],
         'overlord': ['지구의 심장… 이제 내 것이다. 크하하하!', '굶주림을 맛보아라!', '따뜻하구나… 이런 거였나…']}
WHEN = ['등장할 때', '필살기 쓸 때', '쓰러질 때']
os.makedirs('frames', exist_ok=True); parts = []
for b in ['boar', 'witch', 'overlord']:
    name, st, spr, mood = B[b]
    bg = Image.open(A + f'bg/bg-{st}.jpg').convert('RGB').resize((1280, 720)).filter(ImageFilter.GaussianBlur(2))
    bg = Image.blend(bg, Image.new('RGB', bg.size, (0, 0, 0)), 0.45)
    sp = Image.open(A + f'units/{spr}.png').resize((460, 460), Image.NEAREST)
    for i, n in enumerate(['enter', 'ult', 'down']):
        im = bg.copy(); im.paste(sp, (760, 50), sp); d = ImageDraw.Draw(im)
        d.text((60, 60), name, font=ImageFont.truetype(F, 64), fill=(255, 220, 120), stroke_width=4, stroke_fill=(0, 0, 0))
        d.text((64, 150), mood, font=ImageFont.truetype(F, 28), fill=(220, 220, 220), stroke_width=3, stroke_fill=(0, 0, 0))
        d.rounded_rectangle((40, 520, 1240, 690), 24, fill=(20, 14, 30), outline=(255, 210, 110), width=4)
        d.text((70, 535), f'▶ {WHEN[i]}', font=ImageFont.truetype(F, 30), fill=(255, 210, 110))
        d.text((70, 590), LINES[b][i], font=ImageFont.truetype(F, 46), fill=(255, 255, 255))
        fr = f'frames/{b}_{n}.png'; im.save(fr)
        clip = f'frames/{b}_{n}.mp4'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-i', fr, '-i', f'out/vo_{b}_{n}.mp3', '-af', 'apad=pad_dur=0.6', '-shortest',
                        '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-pix_fmt', 'yuv420p', '-r', '24', '-c:a', 'aac', '-b:a', '96k', '-ar', '48000', clip], check=True)
        parts.append(clip)
open('list.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', '/tmp/voice/보스대사_보이스_시안.mp4'], check=True)
