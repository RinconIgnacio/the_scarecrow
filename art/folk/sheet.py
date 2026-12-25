"""Puts pictures side by side for a look.   python sheet.py out.jpg cols width a.png b.png ..."""
import sys
from PIL import Image
o, c, w, *f = sys.argv[1:]; c, w = int(c), int(w); I = [Image.open(x).convert('RGB') for x in f]; I = [i.resize((w, i.height * w // i.width), 3) for i in I]; h = max(i.height for i in I); S = Image.new('RGB', (c * w, h * -(-len(I) // c)))
for k, i in enumerate(I): S.paste(i, (k % c * w, k // c * h))
S.save(o, quality=90)
