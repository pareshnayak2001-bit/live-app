"""Build the user manual: MANUAL.md + screenshots -> img/*.jpg, index.html (web) and Stock_System_Manual.pdf.

  python3 manual/tools/build.py SHOTS_DIR [PROJECT_FILES_DIR]

SHOTS_DIR holds mac_<name>.png / phone_<name>.png from tools/cap.js, extra.js, drawer.js, render_email.js.
Tokens in MANUAL.md:
  {{shot:name|caption}}   Mac + phone side by side      {{mac:name|caption}} / {{phone:name|caption}}  one picture
  {{img:path|caption}}     a picture from the project files folder
  {{diagram}} {{improving}} {{drawer}}   special blocks
"""
import html, os, re, subprocess, sys
import markdown
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MAN = os.path.dirname(HERE)
SHOTS = sys.argv[1] if len(sys.argv) > 1 else '/home/user/shots/out'
PF = sys.argv[2] if len(sys.argv) > 2 else '/mnt/project-files'
IMG = os.path.join(MAN, 'img')
os.makedirs(IMG, exist_ok=True)
used = set()


def jpg(src, name, width, max_ratio):
    """Crop to at most max_ratio (height/width), resize, save as JPEG in img/. Returns the relative path or None."""
    if not os.path.exists(src):     # no new screenshot: keep the picture already in img/ (lets one screen be re-shot alone)
        if os.path.exists(os.path.join(IMG, name + '.jpg')):
            used.add(name + '.jpg'); return 'img/' + name + '.jpg'
        return None
    im = Image.open(src).convert('RGB')
    w, h = im.size
    h2 = min(h, int(w * max_ratio))
    im = im.crop((0, 0, w, h2))
    if w > width:
        im = im.resize((width, int(h2 * width / w)), Image.LANCZOS)
    out = os.path.join(IMG, name + '.jpg')
    im.save(out, 'JPEG', quality=78, optimize=True, progressive=True)
    used.add(name + '.jpg')
    return 'img/' + name + '.jpg'


def mac(name, ratio=1.25):
    return jpg(os.path.join(SHOTS, f'mac_{name}.png'), f'mac_{name}', 1400, ratio)


def phone(name, ratio=3.2):
    return jpg(os.path.join(SHOTS, f'phone_{name}.png'), f'phone_{name}', 520, ratio)


def fig(parts, cap):
    parts = [p for p in parts if p[0]]
    if not parts:
        return f'<p class="missing">[picture missing: {html.escape(cap)}]</p>'
    cells = ''.join(f'<div class="{cls}"><img src="{src}" alt="{html.escape(cap)}" loading="lazy"><span>{lab}</span></div>' for src, cls, lab in parts)
    style = ''
    macs = [s for s, c, _ in parts if c == 'mac']
    if macs and any(c == 'phone' for _, c, _ in parts):   # print: phone picture as tall as the Mac one
        w, h = Image.open(os.path.join(MAN, macs[0])).size
        style = f' style="--ph:{min(215, 0.63 * 188 * h / w):.0f}mm"'
    return f'<figure class="row n{len(parts)}"{style}>{cells}<figcaption>{html.escape(cap)}</figcaption></figure><p class="cap">{html.escape(cap)}</p>'


def pfimg(path, cls='mac', ratio=1.4):
    base = re.sub(r'[^A-Za-z0-9_]+', '_', os.path.splitext(path)[0])
    return jpg(os.path.join(PF, path), 'pf_' + base, 1400 if cls == 'mac' else 520, ratio)


DIAGRAM = '''<figure class="diagram"><svg viewBox="0 0 900 430" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Segoe UI,Roboto,sans-serif" font-size="14">
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#667085"/></marker></defs>
<g fill="#f2f4f7" stroke="#d0d5dd"><rect x="10" y="30" width="190" height="150" rx="12"/></g>
<text x="105" y="56" text-anchor="middle" font-weight="700">Free data</text>
<text x="105" y="82" text-anchor="middle" fill="#475467">NSE daily files</text><text x="105" y="102" text-anchor="middle" fill="#475467">NSE filings, deals</text>
<text x="105" y="122" text-anchor="middle" fill="#475467">Screener pages</text><text x="105" y="142" text-anchor="middle" fill="#475467">AMFI fund NAVs</text><text x="105" y="162" text-anchor="middle" fill="#475467">News sites</text>
<rect x="270" y="20" width="250" height="170" rx="12" fill="#eef4ff" stroke="#2f6bff"/>
<text x="395" y="48" text-anchor="middle" font-weight="700" fill="#1d4ed8">Evening engine (GitHub)</text>
<text x="395" y="74" text-anchor="middle">Weekdays 6:53 PM, 8:37 PM, 9:11 PM</text>
<text x="395" y="98" text-anchor="middle" fill="#475467">rules, portfolios, lists,</text><text x="395" y="118" text-anchor="middle" fill="#475467">scores, alerts, AI checks</text>
<text x="395" y="146" text-anchor="middle" fill="#475467">Gemini (free) for filings,</text><text x="395" y="166" text-anchor="middle" fill="#475467">guidance, promoter review</text>
<rect x="600" y="20" width="290" height="70" rx="12" fill="#ecfdf3" stroke="#12b76a"/><text x="745" y="50" text-anchor="middle" font-weight="700">📧 Email</text><text x="745" y="72" text-anchor="middle" fill="#475467">8:40 PM market · 8:45 AM / 6:45 PM news</text>
<rect x="600" y="105" width="290" height="70" rx="12" fill="#ecfdf3" stroke="#12b76a"/><text x="745" y="135" text-anchor="middle" font-weight="700">✈️ Telegram (+ WhatsApp)</text><text x="745" y="157" text-anchor="middle" fill="#475467">PORTFOLIO bot · NEWS bot · Ask bot</text>
<rect x="600" y="190" width="290" height="60" rx="12" fill="#ecfdf3" stroke="#12b76a"/><text x="745" y="217" text-anchor="middle" font-weight="700">📊 Google Sheets</text><text x="745" y="237" text-anchor="middle" fill="#475467">🚀 tabs copied to your 3 sheets</text>
<rect x="270" y="240" width="250" height="60" rx="12" fill="#fffaeb" stroke="#eab308"/><text x="395" y="266" text-anchor="middle" font-weight="700">Files in the repo (state/)</text><text x="395" y="286" text-anchor="middle" fill="#475467">live_app.json, lists, scores</text>
<rect x="230" y="340" width="330" height="80" rx="12" fill="#f4f3ff" stroke="#7a5af8"/><text x="395" y="368" text-anchor="middle" font-weight="700">📱💻 Live app (phone + Mac)</text><text x="395" y="390" text-anchor="middle" fill="#475467">evening files + live Upstox prices</text><text x="395" y="408" text-anchor="middle" fill="#475467">your trades, funds, diary stay on the device</text>
<rect x="10" y="345" width="190" height="70" rx="12" fill="#f2f4f7" stroke="#d0d5dd"/><text x="105" y="375" text-anchor="middle" font-weight="700">Upstox (live)</text><text x="105" y="397" text-anchor="middle" fill="#475467">9:15 AM to 3:30 PM</text>
<rect x="640" y="345" width="250" height="70" rx="12" fill="#fef3f2" stroke="#f04438"/><text x="765" y="375" text-anchor="middle" font-weight="700">You (Zerodha Kite)</text><text x="765" y="397" text-anchor="middle" fill="#475467">place orders near the close</text>
<g stroke="#667085" stroke-width="2" fill="none" marker-end="url(#a)">
<path d="M200 105 H268"/><path d="M520 55 H598"/><path d="M520 140 H598"/><path d="M520 175 L598 215"/><path d="M395 190 V238"/><path d="M395 300 V338"/><path d="M200 380 H228"/><path d="M560 380 H638"/></g></svg>
<figcaption>How the parts connect. Only the engine makes decisions; the app, email and Telegram show them.</figcaption></figure>'''


def improving():
    src = os.path.join(SHOTS, 'mac_list_imp.png')
    if os.path.exists(src) and Image.open(src).size[1] > 1500 * 1.5 / 1.5 and Image.open(src).size[1] > 1600:
        return fig([(mac('list_imp'), 'mac', 'Mac'), (phone('list_imp'), 'phone', 'iPhone')], '↗ Improving: stocks turning up, with a verdict')
    return fig([(pfimg('improving-flag/mac_improving.png'), 'mac', 'Mac'), (pfimg('improving-flag/phone_improving.png', 'phone', 3.2), 'phone', 'iPhone')],
               '↗ Improving (picture from the build on 10 Dec; the first real evening data arrives with the 10 Dec evening run)')


def drawer():
    a = jpg(os.path.join(SHOTS, 'mac_drawer_SONACOMS.png'), 'mac_drawer_SONACOMS', 560, 6.0)
    b = phone('drawer_SONACOMS', 9.0)
    c = pfimg('live-app/v4_mac_drawer1y.png')
    out = fig([(a, 'tallcard', 'Mac (side panel)'), (b, 'tallcard', 'iPhone')], 'The stock card for SONACOMS, top to bottom (after market close, so no live chart)')
    out += fig([(c, 'mac', 'Mac')], 'The chart with 1 year of daily candles, averages and SuperTrend (needs the Upstox token)')
    return out


def expand(md):
    md = md.replace('{{diagram}}', DIAGRAM).replace('{{improving}}', improving()).replace('{{drawer}}', drawer())

    def rep(m):
        kind, name, cap = m.group(1), m.group(2), m.group(3) or ''
        if kind == 'shot':
            return fig([(mac(name), 'mac', 'Mac'), (phone(name), 'phone', 'iPhone')], cap)
        if kind == 'mac':
            return fig([(mac(name, 1.6 if name.startswith('email') else 1.25), 'mac' if not name.startswith('email') else 'email', 'Mac' if not name.startswith('email') else 'Email')], cap)
        if kind == 'phone':
            return fig([(phone(name, 2.2), 'phone', 'iPhone')], cap)
        if kind == 'img':
            return fig([(pfimg(name), 'mac', '')], cap)
        return m.group(0)
    return re.sub(r'\{\{(shot|mac|phone|img):([^|}]+)\|?([^}]*)\}\}', rep, md)


CSS = '''
:root{--ink:#101828;--mute:#475467;--line:#e4e7ec;--acc:#2f6bff;--bg:#fff}
*{box-sizing:border-box}body{margin:0;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans","Apple Color Emoji","Noto Color Emoji",sans-serif;color:var(--ink);background:var(--bg)}
main{max-width:1060px;margin:0 auto;padding:28px 22px 80px}
h1{font-size:34px;line-height:1.2;margin:10px 0 6px}h2{font-size:25px;margin:46px 0 10px;padding-top:12px;border-top:3px solid var(--acc)}h3{font-size:19px;margin:28px 0 8px}
a{color:var(--acc)}code{background:#f2f4f7;padding:1px 5px;border-radius:4px;font-size:.92em}
blockquote{margin:14px 0;padding:10px 16px;background:#fffaeb;border-left:4px solid #eab308;border-radius:6px;color:#5f4b00}
table{border-collapse:collapse;width:100%;margin:12px 0 18px;font-size:14.5px}th,td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}th{background:#f9fafb}
figure{margin:18px 0 26px}figure.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
figure.row>div{position:relative}figure.row>div span{position:absolute;top:6px;left:6px;background:rgba(16,24,40,.75);color:#fff;font-size:11px;padding:1px 7px;border-radius:9px}
figure.row>div span:empty{display:none}
figure img{width:100%;display:block;border:1px solid var(--line);border-radius:10px;box-shadow:0 2px 10px rgba(16,24,40,.08)}
.mac{flex:1 1 640px}.phone{flex:0 0 260px}.n1 .phone{flex:0 0 320px}.email{flex:0 1 560px}.tallcard{flex:0 0 330px}
figcaption{flex-basis:100%;font-size:13.5px;color:var(--mute);margin-top:2px}
.diagram svg{width:100%;height:auto;border:1px solid var(--line);border-radius:12px;background:#fff}
.missing{color:#b42318}
.cover{padding:30px 0 10px}.cover p{color:var(--mute)}
@media (max-width:700px){main{padding:16px 14px 60px}.phone,.n1 .phone,.tallcard{flex:0 0 80%;margin:0 auto}h1{font-size:28px}table{font-size:13px;display:block;overflow-x:auto}}
@media print{@page{size:A4;margin:12mm 11mm}body{font-size:11pt}main{max-width:none;padding:0}h2{break-before:page;border-top:none;margin-top:0}
 h2#contents,h2:first-of-type{break-before:auto}h3,h4{break-after:avoid}figure.row>div{break-inside:avoid}table,tr{break-inside:avoid}
 figure.row{flex-wrap:nowrap;gap:10px}figure.row figcaption{display:none}figure.row+p.cap{display:block}
 .mac{flex:0 0 63%}.n1 .mac{flex:0 0 100%}.phone{flex:0 0 34%}.n1 .phone{flex:0 0 40%}.email{flex:0 0 75%}.tallcard{flex:0 0 48%}figure img{box-shadow:none}
 .mac img{max-height:215mm;object-fit:contain;object-position:top left}.phone img{height:var(--ph,150mm);object-fit:cover;object-position:top}.n1 .phone img{height:auto;max-height:200mm}
 .tallcard img{max-height:240mm;object-fit:cover;object-position:top}}
p.cap{display:none}
@media print{p.cap{display:block;font-size:9.5pt;color:#475467;margin:-14px 0 18px}}
'''


def main():
    src = open(os.path.join(MAN, 'MANUAL.md'), encoding='utf-8').read()
    body = markdown.markdown(expand(src), extensions=['tables', 'toc', 'sane_lists'])
    page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stock system user manual</title><style>{CSS}</style></head><body><main>{body}</main></body></html>'''
    open(os.path.join(MAN, 'index.html'), 'w', encoding='utf-8').write(page)
    for f in os.listdir(IMG):        # drop pictures no longer used
        if f not in used:
            os.remove(os.path.join(IMG, f))
    print('index.html written,', len(used), 'pictures')
    subprocess.run(['node', os.path.join(HERE, 'pdf.js'), os.path.join(MAN, 'index.html'), os.path.join(MAN, 'Stock_System_Manual.pdf')], check=True)


if __name__ == '__main__':
    main()
