"""Patch the seaside seating and add the dog to the gift edition's scooter trip."""
from pathlib import Path
import sys

path = Path(sys.argv[1])
html = path.read_text()

old = """const oldScene65=scene;scene=function(k){oldScene65(k);if(k==='sea'){let q=main.querySelector('.sea603');if(q){q.replaceChildren();pair65(q,'安靜','sit')}}};"""
assert html.count(old) == 1
html = html.replace(old, "")
start = html.index("const oldSea631=scene;")
end = html.index("</script>", start)
html = html[:start] + """const oldSea631=scene;
scene=function(key){
  oldSea631(key);
  if(key!=='sea')return;
  const stage=main.querySelector('.sea603');
  if(!stage)return;
  stage.classList.add('giftSeaside');
  stage.replaceChildren();
  motion65.sit.forEach((frames,role)=>{
    const actor=new Image();
    actor.alt=names[role];
    actor.className='seasideActor';
    stage.append(actor);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)actor.src=frames.at(-1);
    else play65(actor,'sit',role,true);
  });
};
""" + html[end:]

old = "  scene.append(vehicle);"
assert html.count(old) == 1
html = html.replace(old, old + """
  const dog=new Image();
  dog.className='journeyDog';
  dog.src='./journey-dog.webp';
  dog.alt='跟著機車跑的法鬥';
  scene.append(dog);""")
path.write_text(html + """<style>
.sea603.giftSeaside > .seasideActor {
  width:48%;height:69%;bottom:2%;left:4%;object-fit:contain;
  object-position:center bottom;
}
.sea603.giftSeaside > .seasideActor + .seasideActor {left:48%}
.scene65.giftRide65 .journeyDog {
  left:18%;bottom:3%;width:14%;height:24%;object-position:center bottom;
  transform-origin:center bottom;animation:journeyDogStride .34s ease-in-out infinite;
}
@keyframes journeyDogStride {
  0%,100% {transform:translate(0,0) rotate(3deg) scale(.96,1)}
  50% {transform:translate(3%,-8%) rotate(-5deg) scale(1.04,.98)}
}
.giftRide65.giftRidePaused65 .journeyDog {animation:none}
@media(prefers-reduced-motion:reduce){.scene65.giftRide65 .journeyDog{animation:none}}
</style>""")
