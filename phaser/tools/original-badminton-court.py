"""Share a court illustration between the original solo and co-op matches."""
from pathlib import Path
import sys

page = Path(sys.argv[1])
html = page.read_text()
start = html.index("function badNet(){")
court = """// Coordinates in metres. BWF Laws of Badminton, Diagram A.
function badmintonCourtArt(){
  return `<defs>
    <linearGradient id="badmintonFloor" x2="1" y2="1">
      <stop stop-color="#34786b"/><stop offset=".48" stop-color="#1f6554"/><stop offset="1" stop-color="#164b45"/>
    </linearGradient>
    <pattern id="badmintonWood" width=".33" height="1.8" patternUnits="userSpaceOnUse">
      <rect width=".33" height="1.8" fill="#b48866"/>
      <path d="M.33 0V1.8 M0 .8H.33" fill="none" stroke="#503544" stroke-opacity=".28" stroke-width=".018"/>
    </pattern>
    <pattern id="badmintonMesh" width=".13" height=".1" patternUnits="userSpaceOnUse">
      <path d="M.13 0H0V.1" fill="none" stroke="#d3e1df" stroke-opacity=".62" stroke-width=".025"/>
    </pattern>
  </defs>
  <g class="badmintonMarkings" aria-hidden="true">
    <rect x="-.5" y="-.5" width="7.1" height="14.4" fill="url(#badmintonWood)"/>
    <rect x="-.13" y="-.13" width="6.36" height="13.66" rx=".08" fill="url(#badmintonFloor)" stroke="#473d40" stroke-width=".045"/>
    <g fill="none" stroke="#f7eee0" stroke-width=".04">
      <rect x=".02" y=".02" width="6.06" height="13.36"/>
      <path d="M.48 .02V13.38 M5.62 .02V13.38 M.02 .78H6.08 M.02 12.62H6.08
        M.02 4.74H6.08 M.02 8.66H6.08 M3.05 .02V4.74 M3.05 8.66V13.38"/>
    </g>
    <rect x="0" y="6.67" width="6.1" height=".13" fill="#122b2c" opacity=".4"/>
    <rect x="0" y="6.53" width="6.1" height=".17" fill="#183336"/>
    <rect x="0" y="6.53" width="6.1" height=".17" fill="url(#badmintonMesh)"/>
    <path d="M0 6.53H6.1" stroke="#fff1d5" stroke-width=".04"/>
    <circle cx="0" cy="6.7" r=".095" fill="#e8b579"/>
    <circle cx="6.1" cy="6.7" r=".095" fill="#e8b579"/>
  </g>`;
}
"""
html = html[:start] + court + html[start:]
old = '<rect width="6.1" height="13.4"/><path d="M.46 0V13.4 M5.64 0V13.4 M0 .76H6.1 M0 12.64H6.1 M0 4.72H6.1 M0 8.68H6.1 M3.05 0V4.72 M3.05 8.68V13.4"/><path d="M0 6.7H6.1" stroke-width=".09"/>'
assert html.count(old) == 2
html = html.replace(old, "${badmintonCourtArt()}")
html += """<style>
#bc,#b43court {display:block;margin:8px auto;border-radius:12px;overflow:hidden;box-shadow:0 5px 18px #152b3955}
#b43target,#bc #target {stroke-width:.055}
</style>"""
page.write_text(html)
