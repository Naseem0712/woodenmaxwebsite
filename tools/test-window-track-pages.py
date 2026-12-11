"""Page contract checks; pass --repo-baseline to compare canonical and public anchors."""
import re
import subprocess
import sys
from pathlib import Path
from lxml import html

B = "/products/aluminium-windows"
PAGES = {
    "domal-window-price": ("27mm_domal", 2),
    "3-track-sliding-window": ("27mm_domal", 3),
    "aluminium-sliding-window": ("29mm_premium", 2),
    "system-sliding-window-price": ("35mm_gulf", 2),
    "4-track-sliding-window-price": (None, 4),
}
for page, (series, tracks) in PAGES.items():
    rel = f"{B[1:]}/{page}.html"
    source = Path(rel).read_text()
    d = html.document_fromstring(source)
    canonical = d.xpath('//link[@rel="canonical"]/@href')
    assert canonical == [f"https://woodenmax.in{B}/{page}"], page
    assert len(d.xpath("//h1")) == 1, page
    assert not d.xpath('//*[@data-product="3track-sliding" or @id="calc-track"]'), page
    assert "/js/weos-package-calc.js" not in source and "127.0.0.1" not in source, page
    els = d.xpath('//*[@data-page]')
    if series:
        box, = els
        assert (box.get("data-page"), box.get("data-series"), int(box.get("data-tracks"))) == (page, series, tracks)
        assert not box.xpath('.//select[@name="tracks"]') and len(box.xpath('.//*[@data-size]')) >= 4, page
        assert len(box.xpath('.//*[@data-window-quote]')) == 1, page
    else:
        box, = els
        assert (box.get("data-page"), box.get("data-series"), int(box.get("data-tracks"))) == (page, "4track_budget", 4)
        assert "3-track costing model as a budget reference only" in source
        assert not box.xpath('.//select[@name="tracks"]')
        assert len(box.xpath('.//img[@data-four-track-layout]')) == 1
        assert box.xpath('.//select[@name="stack_side"]/option/@value') == ["right", "left"]
        assert box.xpath('.//select[@name="glass"]/option[@value="8mm_toughened"]')
    assert len(d.xpath('//main//table')) >= 4, page
    assert len(d.xpath('//main//h3')) >= 4, page
    assert len(d.xpath('//*[@data-add-estimate]')) == 1
    assert 'in Hyderabad' not in d.xpath('string(//main)')
    assert len(d.xpath('//select[@name="finish"]//option')) >= 7
    assert d.xpath('//a[contains(@class,"wm-calculator-finder")]/@href')
    org = html.document_fromstring(subprocess.check_output(['git','show',f'f9ccc58:{rel}']).decode())
    def gallery_images(doc):
        return [(x.get('src'), x.get('srcset'), x.get('alt')) for x in doc.xpath('//*[@id="product-main-image"]/ancestor::div[contains(@class,"product-image-gallery")]//img')]
    assert gallery_images(d) and gallery_images(d) == gallery_images(org), page
    ids = d.xpath('//*[@id]/@id')
    assert len(ids) == len(set(ids)), page
    for href in d.xpath('//main//a/@href'):
        if href.startswith('#'):
            assert href[1:] in ids, (page, href)
        elif href.startswith(B+'/'):
            assert Path(href[1:]+'.html').exists(), (page, href)
    if '--repo-baseline' in sys.argv:
        ref = sys.argv[sys.argv.index('--repo-baseline')+1]
        old = html.document_fromstring(subprocess.check_output(['git','show',f'{ref}:{rel}']))
        assert set(x for x in old.xpath('//main//a/@href') if not x.startswith('/images/')) <= set(d.xpath('//main//a/@href')), page
        assert canonical == old.xpath('//link[@rel="canonical"]/@href')
        assert set(x for x in old.xpath('//body//*[@id]/@id') if re.match(r'price-calculator',x)) <= set(ids), page
    print(f"{page}: {tracks}-track, canonical and links OK")
