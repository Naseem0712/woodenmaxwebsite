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
        assert not els and 'No 4-track online calculator' in source, page
    assert len(d.xpath('//main//table')) >= 4, page
    assert len(d.xpath('//main//h3')) >= 4, page
    assert len(d.xpath('//*[@data-add-estimate]')) == 1
    assert 'in Hyderabad' not in d.xpath('string(//main)')
    assert len(d.xpath('//select[@name="finish"]//option')) >= 7
    assert d.xpath('//a[contains(@class,"wm-calculator-finder")]/@href')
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
        assert set(old.xpath('//main//a/@href')) <= set(d.xpath('//main//a/@href')), page
        assert canonical == old.xpath('//link[@rel="canonical"]/@href')
        assert set(x for x in old.xpath('//body//*[@id]/@id') if re.match(r'price-calculator',x)) <= set(ids), page
    print(f"{page}: {tracks}-track, canonical and links OK")
