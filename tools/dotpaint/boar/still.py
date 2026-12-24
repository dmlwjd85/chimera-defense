from dot3 import *
im=np.zeros((gh,gw,4),np.uint8); im[ins,:3]=RGB[out[ins]]; im[ins,3]=255
a=Image.fromarray(im); bb=a.getbbox(); a=a.crop(bb); a.save('en_boss_boar_new.png'); print(a.size, len({p[:3] for p in a.get_flattened_data() if p[3]}))
