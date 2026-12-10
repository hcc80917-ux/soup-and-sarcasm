"""Apply the helmeted ride atlas to the original V6.3.1 game flow."""
from pathlib import Path
import shutil
import sys

root, atlas = map(Path,sys.argv[1:3])
index = root / "index.html"
page = index.read_text()
start = page.index("function ride65(host,n)")
end = page.index("\nfunction pair65", start)
ride = """function ride65(host,n){
  const scene=stage65(host,'環島');
  scene.classList.add('road65','giftRide65');
  const vehicle=document.createElement('div');
  vehicle.className='giftVehicle65';
  vehicle.role='img';
  vehicle.setAttribute('aria-label','狗嘴教練和黃雞湯戴安全帽一起騎機車');
  scene.append(vehicle);
  if(!document.getElementById('rideNext65')){
    scene.classList.add('giftRidePaused65');
    const back=document.getElementById('extraBack');
    back.textContent='返回小島';
    back.onclick=()=>show('map');
    return;
  }
  const next=document.getElementById('rideNext65');
  const pause=document.createElement('button');
  pause.type='button';
  pause.textContent='停留欣賞風景';
  next.before(pause);
  pause.onclick=()=>{
    const paused=scene.classList.toggle('giftRidePaused65');
    pause.textContent=paused?'繼續旅程':'停留欣賞風景';
    next.disabled=paused;
    document.getElementById('rideStatus65').textContent=paused?'停下來，一起看看風景。':'一起出發，沿途看看風景。';
  };
}"""
stylesheet = """<style id="gift-ride-style">
.giftRide65{animation:giftRideRoad 18s linear infinite alternate}
.giftRide65 .giftVehicle65{position:absolute;width:43%;aspect-ratio:1;left:28.5%;bottom:0;background:url('./ride-pair.png') 0 0 / 300% 200% no-repeat;animation:giftRideFrames 1s steps(1,end) infinite}
.giftRide65.giftRidePaused65,.giftRide65.giftRidePaused65 .giftVehicle65{animation-play-state:paused}
@keyframes giftRideRoad{from{background-position:100% 50%}to{background-position:0% 50%}}
@keyframes giftRideFrames{0%{background-position:0 0}16.6667%{background-position:50% 0}33.3333%{background-position:100% 0}50%{background-position:0 100%}66.6667%{background-position:50% 100%}83.3333%{background-position:100% 100%}}
@media(prefers-reduced-motion:reduce){.giftRide65,.giftRide65 .giftVehicle65{animation:none}}
</style>"""
updated = page[:start] + ride + page[end:]
if 'id="gift-ride-style"' not in updated:
    updated=updated.replace("</header>", "</header>"+stylesheet,1)
index.write_text(updated)
shutil.copyfile(atlas,root/"ride-pair.png")
