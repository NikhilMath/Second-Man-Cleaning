"""Build a print-ready black & white business flyer (US Letter, 8.5x11in).

Run from the repo root:  python3 flyer/build.py
Outputs flyer/flyer.pdf (print this) and flyer/flyer.png (preview).
Pure black ink on white paper, so it prints cleanly on any home or office printer.
"""
import pathlib, subprocess

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
HERE = pathlib.Path(__file__).resolve().parent

PHONE = "(435) 227-5389"
EMAIL = "office@secondmancleaning.com"
SITE = "secondmancleaning.com"
QR_URL = "https://secondmancleaning.com/estimate"  # forwards to the instant estimate on the homepage

# The site logo (assets/favicon.svg), recolored to black and white.
LOGO = """<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="#fff"/><path fill="#000" d="M10.08 56.5V55.38Q10.08 54.9 10.31 54.32Q10.53 53.75 10.92 53.43Q14.65 50.44 18.64 47.54Q22.63 44.65 26.04 41.55Q29.46 38.45 31.57 34.86Q33.68 31.27 33.68 26.87Q33.68 25.1 33.08 22.99Q32.49 20.88 31.01 19.36Q29.53 17.85 26.81 17.85Q24.89 17.85 23.76 18.46Q22.63 19.07 22.05 19.94Q21.48 20.81 21.23 21.58Q20.64 23.14 20.05 24.71Q19.46 26.28 18.86 27.85Q18.51 28.96 17.9 30.01Q17.29 31.06 15.45 31.06Q14.16 31.06 12.89 30.57Q11.61 30.08 10.76 29.02Q9.9 27.95 9.9 26.32Q9.9 24.68 10.92 22.62Q11.96 20.53 14.37 18.68Q16.77 16.84 20.27 15.67Q23.78 14.5 27.99 14.5Q37.06 14.5 41.45 17.69Q45.84 20.88 45.84 26.84Q45.84 30.43 43.82 33.46Q41.8 36.49 38.5 39.06Q35.21 41.62 31.32 43.78Q27.44 45.94 23.71 47.82H47.1L46.75 56.5Z"/><path fill="#000" transform="translate(52 13) scale(8)" d="M0 -1C0.12 -0.35 0.35 -0.12 1 0C0.35 0.12 0.12 0.35 0 1C-0.12 0.35 -0.35 0.12 -1 0C-0.35 -0.12 -0.12 -0.35 0 -1Z"/></svg>"""

CHECK = "&#10003;"

SERVICES = [
    ("Trash removal", ["Every bin emptied", "Liners replaced", "Trash taken out"]),
    ("Restrooms", ["Toilets and sinks scrubbed", "Surfaces sanitized", "Soap and paper restocked"]),
    ("Floors &amp; offices", ["Floors vacuumed and mopped", "Desks and surfaces dusted", "Work areas wiped down"]),
]

STEPS = [
    ("Get your instant estimate", "Scan the code or visit our site. See your monthly price range in under 2 minutes."),
    ("Free walkthrough", "The owners reach out within 24 hours, walk your space and give you a final quote."),
    ("We start cleaning", "Pick your start date. We clean after 6 pm, so you open to a clean workplace."),
]

WHY = [
    ("Licensed &amp; insured", "Certificate of insurance on request."),
    ("Veteran owned &amp; operated", "Co-owner is a U.S. Army veteran."),
    ("Locally owned", "Born and raised in Cache Valley."),
    ("Background-checked staff", "Screened before entering your site."),
    ("Same crew every visit", "We bring our own supplies."),
    ("Satisfaction guarantee", "Free re-clean within 24 hours."),
]

TOWNS = "Logan · North Logan · Hyde Park · Smithfield · Richmond · Lewiston · River Heights · Providence"

CSS = """
@page{size:8.5in 11in;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff;color:#000}
body{font-family:Inter,system-ui,sans-serif;font-size:10.5pt;line-height:1.4}
.page{width:8.5in;height:11in;padding:.4in .5in;display:flex;flex-direction:column;gap:.17in;overflow:hidden}
.serif{font-family:Fraunces,Georgia,serif;font-weight:600;letter-spacing:-.01em}
.eyebrow{font-size:8.5pt;font-weight:600;letter-spacing:.16em;text-transform:uppercase}

/* Header band */
.top{background:#000;color:#fff;border-radius:.14in;padding:.18in .28in;display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:.14in}
.brand svg{width:.62in;height:.62in}
.brand .name{font-size:23pt;line-height:1}
.brand .eyebrow{margin-top:.06in}
.top .phone{text-align:right}
.top .phone b{display:block;font-size:19pt;font-weight:600;letter-spacing:.01em}
.top .phone span{font-size:9pt}

/* Hero */
.hero{display:grid;grid-template-columns:1fr 2.35in;gap:.3in;align-items:center}
.hero h1{font-size:30pt;line-height:1.04}
.hero p{margin-top:.1in;font-size:11pt}
.price{border:2.5pt solid #000;border-radius:.14in;padding:.16in .2in}
.price .from{font-size:9pt;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
.price .amt{font-size:30pt;line-height:1.05}
.price .amt small{font-family:Inter,sans-serif;font-size:11pt;font-weight:400}
.price ul{list-style:none;margin-top:.08in;border-top:1pt solid #000;padding-top:.08in;display:grid;gap:.03in;font-size:9.5pt}

h2{font-size:14.5pt;margin-bottom:.08in;display:flex;align-items:center;gap:.12in}
h2::after{content:"";flex:1;border-top:1.25pt solid #000}

ul.checks{list-style:none;display:grid;gap:.035in}
ul.checks li{padding-left:.18in;text-indent:-.18in}
ul.checks li::before{content:"\\2713";font-weight:700;display:inline-block;width:.18in;text-indent:0}

.services{display:grid;grid-template-columns:repeat(3,1fr);gap:.18in}
.svc{border:1.25pt solid #000;border-radius:.12in;padding:.11in .14in;font-size:10pt}
.svc h3{font-size:12.5pt;margin-bottom:.05in}

.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:.18in}
.step{display:flex;gap:.1in}
.step .n{flex:none;width:.36in;height:.36in;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-size:14pt}
.step b{display:block;font-size:11pt;margin-bottom:.02in}
.step p{font-size:9.5pt}

.why{display:grid;grid-template-columns:repeat(3,1fr);gap:.09in .2in}
.why div{font-size:9pt;line-height:1.3;padding-left:.2in;position:relative}
.why div::before{content:"\\2713";position:absolute;left:0;font-weight:700;font-size:11pt}
.why b{font-size:10pt}

/* Call to action */
.cta{margin-top:auto;border:2.5pt solid #000;border-radius:.14in;display:grid;grid-template-columns:1.25in 1fr;gap:.25in;align-items:center;padding:.16in .22in}
.qr{width:1.25in;height:1.25in}
.qr svg{width:100%;height:100%;display:block}
.cta h3{font-size:17pt;line-height:1.1;margin-top:.03in}
.cta p{font-size:10pt;margin-top:.05in}
.contact{display:flex;flex-wrap:wrap;gap:.04in .3in;margin-top:.1in;font-size:11pt;font-weight:600}
.towns{font-size:8.5pt;text-align:center}
.towns b{letter-spacing:.14em;text-transform:uppercase;font-size:7.5pt;margin-right:.06in}
"""


def page():
    services = "".join(
        f'<div class="svc"><h3 class="serif">{t}</h3><ul class="checks">{"".join(f"<li>{i}</li>" for i in items)}</ul></div>'
        for t, items in SERVICES)
    steps = "".join(
        f'<div class="step"><div class="n serif">{n}</div><div><b>{t}</b><p>{d}</p></div></div>'
        for n, (t, d) in enumerate(STEPS, 1))
    why = "".join(f"<div><b>{t}</b><br>{d}</div>" for t, d in WHY)
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,600;1,600&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"></script>
<style>{CSS}</style></head><body><div class="page">

<header class="top">
  <div class="brand">{LOGO}<div><div class="name serif">Second Man Cleaning</div><div class="eyebrow">Commercial cleaning · Logan, Utah</div></div></div>
  <div class="phone"><b>{PHONE}</b><span>Call for a free quote</span></div>
</header>

<section class="hero">
  <div>
    <h1 class="serif">A clean workplace, every single day.</h1>
    <p>Commercial cleaning for offices, shops and workplaces in Logan and nearby Cache Valley towns. We take out the trash, clean the restrooms and keep your floors spotless, <b>after hours</b>, so your team never has to.</p>
  </div>
  <div class="price">
    <div class="from">Plans from</div>
    <div class="amt serif">$250<small> / month</small></div>
    <ul class="checks"><li>Free on-site walkthrough</li><li>Final quote up front</li><li>No contract, cancel anytime</li></ul>
  </div>
</section>

<section>
  <h2 class="serif">What every clean includes</h2>
  <div class="services">{services}</div>
</section>

<section>
  <h2 class="serif">How it works</h2>
  <div class="steps">{steps}</div>
</section>

<section>
  <h2 class="serif">Why Second Man</h2>
  <div class="why">{why}</div>
</section>

<section class="cta">
  <div class="qr" id="qr"></div>
  <div>
    <div class="eyebrow">Scan for an instant estimate</div>
    <h3 class="serif">See your monthly price in under 2 minutes.</h3>
    <p>Then book a free walkthrough. You deal directly with the owners, Nikhil Math and Grayson Nielsen.</p>
    <div class="contact"><span>{PHONE}</span><span>{EMAIL}</span><span>{SITE}</span></div>
  </div>
</section>

<div class="towns"><b>Serving</b>{TOWNS}</div>

</div>
<script>
var q = qrcode(0, 'M'); q.addData('{QR_URL}'); q.make();
document.getElementById('qr').innerHTML = q.createSvgTag({{cellSize: 4, margin: 0, scalable: true}});
</script>
</body></html>"""


def chrome(*args):
    subprocess.run([CHROME, "--headless", "--hide-scrollbars", "--virtual-time-budget=8000", *args],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


if __name__ == "__main__":
    html = HERE / "flyer.html"
    html.write_text(page())
    chrome("--no-pdf-header-footer", f"--print-to-pdf={HERE / 'flyer.pdf'}", html.as_uri())
    chrome("--force-device-scale-factor=1.5", "--window-size=816,1056", f"--screenshot={HERE / 'flyer.png'}", html.as_uri())
    print("Built flyer/flyer.pdf and flyer/flyer.png")
