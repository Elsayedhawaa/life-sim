import json, os
from PIL import Image, ImageDraw, ImageFont
credits = json.load(open('assets/cars/credits.json'))
items = sorted(credits.items(), key=lambda kv: kv[0])
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13)
small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
CW, CH, LAB = 320, 180, 30
cols, rows = 4, 3
per = cols * rows
os.makedirs('/downloads/sheets', exist_ok=True)
for s in range((len(items) + per - 1) // per):
    chunk = items[s*per:(s+1)*per]
    sheet = Image.new('RGB', (cols*CW, rows*(CH+LAB)), (245,245,245))
    d = ImageDraw.Draw(sheet)
    for i, (slug, m) in enumerate(chunk):
        cx, cy = (i % cols)*CW, (i // cols)*(CH+LAB)
        p = os.path.join('assets/cars', m['file'])
        try:
            im = Image.open(p).convert('RGB').resize((CW, CH), Image.LANCZOS)
            sheet.paste(im, (cx, cy))
        except Exception as e:
            d.text((cx+6, cy+40), f'MISSING {m["file"]}', fill=(200,0,0), font=font)
        d.text((cx+4, cy+CH+2), f'{m["brand"]} {m["model"]} [{m["body"]}]', fill=(10,10,10), font=font)
        d.text((cx+4, cy+CH+16), m['commonsTitle'][5:48], fill=(90,90,90), font=small)
        d.rectangle([cx, cy, cx+CW-1, cy+CH+LAB-1], outline=(200,200,200))
    out = f'/downloads/sheets/cars-{s+1}.png'
    sheet.save(out)
    print(out, sheet.size)
