"""Give the seaside save point its own rocky cove background in the gift edition."""
from pathlib import Path
import sys

page = Path(sys.argv[1])
html = page.read_text()
anchor = "  stage.classList.add('giftSeaside');"
assert html.count(anchor) == 1
html = html.replace(anchor, anchor + """
  stage.style.backgroundImage = `url('./peacock-cove.webp'), url('${art60['安靜']}')`;""")
page.write_text(html)
