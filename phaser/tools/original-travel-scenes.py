"""Apply to the gift HTML after original-run-art.py. Install travel-scenes.webp beside it."""
from pathlib import Path
import sys

page = Path(sys.argv[1])
html = page.read_text()
def replace(old, new):
    global html
    if html.count(old) != 1:
        raise ValueError(old)
    html = html.replace(old, new)

replace("scene.classList.add('road65','giftRide65');", """scene.classList.add('road65','giftRide65');
  scene.style.backgroundImage='none';
  scene.style.setProperty('--view-x', n%2?'100%':'0%');
  scene.style.setProperty('--view-y', Math.floor(n/2)*25+'%');
  const panorama=document.createElement('div');
  panorama.className='journeyPanorama';
  panorama.setAttribute('aria-hidden','true');
  panorama.innerHTML='<i></i><i></i><i></i>';
  scene.append(panorama);""")
replace("d.classList.add('finish65');", """d.classList.add('finish65');
d.style.backgroundImage="url('./travel-scenes.webp')";
d.style.backgroundPosition=(title.includes('衝線')?'100%':'0%')+' 100%';
d.setAttribute('aria-label',title.includes('衝線')?'古都半馬雙人衝線':'湖畔百日跑步雙人衝線');""")
replace("d.append(im);play65(im,'run',i)", """d.append(im);play65(im,'run',i);
const stop=()=>{im.dataset.finished='1';im.src=characterStride[i][2][0]};
if(matchMedia('(prefers-reduced-motion: reduce)').matches)stop();
else im.addEventListener('animationend',stop,{once:true})""")
replace("function frame(t){if(!im.isConnected)return;let n=Math.floor((t-start)/(kind", "function frame(t){if(!im.isConnected||im.dataset.finished)return;let n=Math.floor((t-start)/(kind")
page.write_text(html + """<style>
.scene65.giftRide65,.scene65.finish65{aspect-ratio:2/1}
.scene65.giftRide65{animation:none}
.journeyPanorama{position:absolute;inset:0;width:300%;display:flex;animation:journeyScroll 28s linear infinite}
.journeyPanorama i{width:33.333333%;background-image:url('./travel-scenes.webp');background-size:200% 500%;background-position:var(--view-x) var(--view-y)}
.journeyPanorama i:nth-child(2){transform:scaleX(-1)}
@keyframes journeyScroll{to{transform:translateX(-66.666667%)}}
.giftRidePaused65 .journeyPanorama{animation-play-state:paused}
.scene65.giftRide65 .giftVehicle65{width:29%;left:33%;bottom:3%}
.scene65.finish65{background-size:200% 500%}
.finish65:before{content:'';position:absolute;left:62%;top:66%;bottom:0;width:2.5%;background:repeating-conic-gradient(#fff 0 25%,#443545 0 50%) 0 0 / 12px 12px;transform:skewX(-9deg)}
.scene65.finish65:after{content:'終點';right:auto;left:60%;top:57%;bottom:auto;border:0;border-radius:4px;padding:1px 7px;background:#6d4053;font-size:clamp(11px,2vw,18px)}
.scene65.finish65 img{left:4%;bottom:16%;width:11%;height:21%;animation:journeyFinish 3.2s linear both;z-index:1}
.scene65.finish65 img+img{bottom:2%;animation-delay:0s}
@keyframes journeyFinish{0%{left:4%}78%{left:67%}100%{left:83%}}
@media(prefers-reduced-motion:reduce){.journeyPanorama{animation:none}.scene65.finish65 img{animation:none;left:83%}}
</style>""")
