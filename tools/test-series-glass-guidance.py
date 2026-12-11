"""Validate stated glass ranges separately from live pricing choices."""
from pathlib import Path
from lxml import html

root = Path("products/aluminium-windows")
guide = html.fromstring((root / "system-window-glass-options.html").read_text())
rows = {
    r.xpath("string(th)"): r.xpath("string(td[1])")
    for r in guide.xpath('//*[@id="wm-glass-thickness-by-series"]//tbody/tr')
}
assert rows == {
    "50 mm Euro casement": "5–28 mm", "40 mm casement": "5–22 mm",
    "S27 Domal": "5–18 mm overall", "S35 Gulf sliding": "5–28 mm",
    "S25 sliding": "5–8 mm", "40 mm Prestige sliding": "5–35 mm",
}
for page, limit in (("domal-window-price", 18), ("3-track-sliding-window", 18),
                    ("system-sliding-window-price", 28), ("system-casement-window-price", 28)):
    doc = html.fromstring((root / f"{page}.html").read_text())
    options = doc.xpath('//select[@name="glass"]/option[starts-with(@value,"dgu_custom_")]')
    assert max(int(o.get("value").split("_")[-1]) for o in options) == limit, page
    assert all("custom quote" in o.text_content() for o in options), page
    assert doc.xpath('//select[@name="glass"]/option[@value="6mm_toughened"]'), page
print("Six distinct series and matched custom DGU limits verified")
