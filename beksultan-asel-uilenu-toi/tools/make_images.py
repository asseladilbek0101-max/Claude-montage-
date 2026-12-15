# Pictures for the page, made from the photos in src/ (all saved at 2x the CSS size;
# the first-page picture hero.jpg is made by tools/hero_photo.py):
#   card.jpg      gypsophila card with the gold seal (gyps_card.jpg)
#   torn.jpg      gold swallows and flowers (swallows.jpg) for the torn-edge picture and the intro
#   emb.jpg       embroidered flowers (embroidery.jpg) behind the date and calendar
#   env.jpg       sage embossed paper with flowers (sage_frame.jpg) for the envelope
#   env_in.jpg    plain sage paper for the inside of the envelope
#   sage_tex.jpg  darker sage paper for the circles; deep_tex.jpg for the footer and buttons
import numpy as np
from PIL import Image
import os
os.chdir(os.path.join(os.path.dirname(__file__), '..'))

def save(a, name, q=92):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('assets/' + name, quality=q)

# ---------- card, torn picture, embroidery ----------
Image.open('src/gyps_card.jpg').convert('RGB').resize((752, 1128), Image.LANCZOS).save('assets/card.jpg', quality=93)
sw = Image.open('src/swallows.jpg').convert('RGB')
th = round(941 * 677 / 478)
sw.crop((0, 120, 941, 120 + th)).resize((956, 1354), Image.LANCZOS).save('assets/torn.jpg', quality=92)
sw.resize((876, 1557), Image.LANCZOS).save('assets/intro_bg.jpg', quality=90)
emb = Image.open('src/embroidery.jpg').convert('RGB').resize((876, 1557), Image.LANCZOS)
emb.save('assets/emb.jpg', quality=92)

# ---------- envelope ----------
sf = Image.open('src/sage_frame.jpg').convert('RGB')
env = sf.resize((876, 1557), Image.LANCZOS).crop((0, 12, 876, 12 + 1534))
env.save('assets/env.jpg', quality=93)
a = np.asarray(sf).astype(np.float32)
plain = a[430:1430, 250:830]                      # flowerless centre of the paper
B0 = plain.reshape(-1, 3).mean(0)
var = plain - B0
pl = Image.fromarray(np.clip(B0 + var, 0, 255).astype(np.uint8))
pl2 = np.asarray(pl.resize((876, 1534), Image.LANCZOS)).astype(np.float32) - B0
save(B0 + pl2, 'env_in.jpg')
# circles: deeper sage with the same embossed grain; footer and buttons deeper still
v = np.asarray(pl.resize((600, 600), Image.LANCZOS)).astype(np.float32) - B0
save(np.array([133, 146, 124], np.float32) + v * 0.9, 'sage_tex.jpg')
save(np.array([103, 117, 96], np.float32) + v * 0.8, 'deep_tex.jpg')
print('ok', B0.round(1))
