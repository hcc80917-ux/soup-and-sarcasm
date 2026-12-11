"""Make quiet-area and seaside sitting animations share stable, decoded frames."""
from pathlib import Path
import sys

path = Path(sys.argv[1])
html = path.read_text()
start = html.index("  motion65.sit.forEach((frames,role)=>{")
end = html.index("\n};", start)
html = html[:start] + "  seatPair(stage);" + html[end:]
old = "pair65(host,'安靜','sit')"
assert html.count(old) == 1
html = html.replace(old, "seatPair(stage65(host,'安靜'))")
start = html.index("const oldSea631=scene;")
html = html[:start] + """function seatPair(stage){
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.classList.add('seatedPair');
  const actors=motion65.sit.map((poses,role)=>{
    const actor=document.createElement('div');
    actor.className='seatedActor';
    actor.setAttribute('role','img');
    actor.setAttribute('aria-label',names[role]);
    stage.append(actor);
    return poses.map((src,index)=>{
      const frame=new Image();
      frame.alt='';
      frame.className='seatedFrame';
      const firstFrame=reducedMotion?poses.length-1:0;
      frame.classList.toggle('current',index===firstFrame);
      frame.src=src;
      actor.append(frame);
      return frame;
    });
  });
  if(reducedMotion)return;
  Promise.all(actors.flat().map(frame=>frame.decode())).then(()=>{
    if(!stage.isConnected)return;
    let index=0;
    const step=()=>{
      if(!stage.isConnected)return;
      for(const frames of actors){
        frames[index].classList.remove('current');
        frames[index+1].classList.add('current');
      }
      index++;
      if(index<actors[0].length-1)setTimeout(step,260);
    };
    setTimeout(step,260);
  }).catch(()=>{
    // Keep an available complete pose if one of the animation images failed.
    for(const frames of actors){
      const fallback=[...frames].reverse().find(frame=>frame.complete&&frame.naturalWidth>0);
      if(fallback)frames.forEach(frame=>frame.classList.toggle('current',frame===fallback));
    }
  });
}
""" + html[start:]
start = html.index(".sea603.giftSeaside > .seasideActor {")
end = html.index(".scene65.giftRide65 .journeyDog", start)
html = html[:start] + """.seatedPair > .seatedActor {
  position:absolute;width:43%;height:65%;bottom:6%;left:5%;pointer-events:none;
}
.seatedPair > .seatedActor + .seatedActor {left:52%}
.seatedPair > .seatedActor > img.seatedFrame {
  position:absolute;inset:0;width:100%;height:100%;max-width:none;
  object-fit:contain;object-position:center bottom;
  filter:drop-shadow(0 3px 2px #0005);visibility:hidden;
}
.seatedPair > .seatedActor > img.current {visibility:visible}
""" + html[end:]
path.write_text(html)
