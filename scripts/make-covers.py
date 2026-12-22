# python scripts/make-covers.py — обложки 640×360 для карточек «Новостей» и «Статей»: img/cover/<slug>.webp (≈ 15–50 КБ вместо 150).
# Берёт первую картинку записи (api/_lib/news-posts.js, api/_lib/articles.js) и ничего в ней не дорисовывает. Новая запись — запусти ещё раз.
import json, os, subprocess
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
JS = "Promise.all(['news-posts','articles'].map(f=>import('./api/_lib/'+f+'.js'))).then(([n,a])=>console.log(JSON.stringify([...n.POSTS,...a.ARTICLES].filter(p=>p.shots&&p.shots[0]).map(p=>[p.slug,p.shots[0].src]))))"
rows = json.loads(subprocess.run(['node', '-e', JS], cwd=ROOT, capture_output=True, text=True, encoding='utf-8').stdout)
os.makedirs(os.path.join(ROOT, 'img/cover'), exist_ok=True)
total = 0
for slug, src in rows:
    out = os.path.join(ROOT, 'img/cover', slug + '.webp')
    im = Image.open(ROOT + src).convert('RGB')
    w, h = im.size
    if w * 9 > h * 16: nw = h * 16 // 9; im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    elif w * 9 < h * 16: nh = w * 9 // 16; im = im.crop((0, 0, w, nh))
    im.resize((640, 360), Image.LANCZOS).save(out, quality=72, method=6)
    total += os.path.getsize(out)
print(len(rows), 'обложек,', total // 1024, 'КБ')
