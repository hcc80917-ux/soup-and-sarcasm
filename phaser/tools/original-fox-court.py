"""Style the three gift-edition basketball views as the Fox Court."""
from pathlib import Path
import sys

page = Path(sys.argv[1])
html = page.read_text()


def replace(old, new, count=1):
    global html
    assert html.count(old) == count, old
    html = html.replace(old, new)


# Apply the same floor to the solo and online shooting challenge.
replace('<svg viewBox="0 0 320 300" style="width:100%;max-width:390px;max-height:48vh;background:#33283f',
        '<svg class="foxShotCourt" viewBox="0 0 320 300" style="width:100%;max-width:390px;max-height:48vh;background:#33283f', 2)
replace('<rect width="24" height="40" fill="#c99560"/><path d="M0 0V40M12 0V40M0 20H12" stroke="#b27e4d" stroke-width=".7"/>',
        '<rect width="24" height="40" fill="#5b426f"/><path d="M0 0V40M12 0V40M0 20H12" stroke="#ba91bd" stroke-opacity=".25" stroke-width=".5"/>', 2)
replace('fill="#9166a5" fill-opacity=".5"', 'fill="#a95775" fill-opacity=".6"', 2)
replace('<path d="M144 253L147 235 160 244 173 235 176 253 160 265Z" fill="#76509b"/>',
        '<g transform="translate(160 251) scale(.56)"><path d="M-29 4L-27 -31 -4 -15H4L27 -31 29 4 0 28Z" fill="#de9a64"/><path d="M-29 4L-7 8 0 19 7 8 29 4 0 28Z" fill="#fff0d8"/><path d="M-14 0L-8 4 M14 0L8 4 M-3 15H3" fill="none" stroke="#54374c" stroke-width="4" stroke-linecap="round"/></g>', 2)

replace("const hoop=[50,12];", "const hoop=[50,12], longShotDistance=48;")
replace("let pts=d>48?2:1", "let pts=d>longShotDistance?2:1")
replace("i===1&&d>48?.13:0", "i===1&&d>longShotDistance?.13:0")

# Canvas floor is static, so paint it once per match and keep actors above it.
start = html.index("function drawCourt(){let w=600,h=560;")
end = html.index("for(let i=0;i<2;i++){let x=p[i][0]*6", start)
html = html[:start] + """function paintFoxFloor(ctx, w, h){
  const sunset=ctx.createLinearGradient(0,0,w,h);
  sunset.addColorStop(0,'#ad666e');
  sunset.addColorStop(.48,'#654972');
  sunset.addColorStop(1,'#3b2a52');
  ctx.fillStyle=sunset;
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#e9b4a32b';
  for(let x=0;x<w;x+=30)ctx.fillRect(x,0,1,h);
  ctx.strokeStyle='#fff1d9';
  ctx.lineWidth=3;
  ctx.strokeRect(12,12,576,536);
  ctx.fillStyle='#ae586d80';
  ctx.fillRect(202,12,196,205);
  ctx.strokeRect(202,12,196,205);
  ctx.beginPath();
  ctx.arc(300,217,72,0,Math.PI*2);
  ctx.stroke();

  // The arc shares the basket coordinates and distance threshold used by shot().
  ctx.save();
  ctx.beginPath();
  ctx.rect(12,12,576,536);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(hoop[0]*6,hoop[1]*5.6,longShotDistance*6,longShotDistance*5.6,0,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(300,410);
  const fox=new Path2D('M-28 5L-27 -32 -4 -14H4L27 -32 28 5 0 30Z');
  ctx.fillStyle='#e6a474';
  ctx.fill(fox);
  ctx.fillStyle='#ffebd1';
  ctx.fill(new Path2D('M-28 5L-7 8 0 19 7 8 28 5 0 30Z'));
  ctx.strokeStyle='#5b3d52';
  ctx.lineWidth=4;
  ctx.lineCap='round';
  ctx.stroke(new Path2D('M-14 0L-8 4 M14 0L8 4 M-3 15H3'));
  ctx.restore();
  ctx.fillStyle='#fff7e8';
  ctx.fillRect(270,48,60,5);
  ctx.strokeStyle='#ff8546';
  ctx.beginPath();
  ctx.arc(300,67,12,0,Math.PI*2);
  ctx.stroke();
}
const floor=document.createElement('canvas');
floor.width=c.width;
floor.height=c.height;
paintFoxFloor(floor.getContext('2d'),floor.width,floor.height);
function drawCourt(){ctx.drawImage(floor,0,0);""" + html[end:]
replace("ctx.fillText(i?'PG':'C',x,y+10)", """ctx.fillStyle=i?'#2e2534':'#fff8e9';
ctx.fillText(i?'11':'25',x,y+10)""")
html += """<style>
#duelCourt,.foxShotCourt{box-shadow:0 6px 16px #33233c45}
</style>"""
page.write_text(html)
