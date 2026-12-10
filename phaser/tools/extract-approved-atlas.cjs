const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const [source, output] = process.argv.slice(2);
if (!source || !output) throw new Error('Usage: node extract-approved-atlas.cjs source.jpeg output');
const size = execFileSync('magick', ['identify','-format','%wx%h',source], {encoding:'utf8'});
if (size !== '1536x1024') throw new Error('Unexpected source dimensions: '+size);
const rgb=execFileSync('magick',[source,'-alpha','off','-depth','8','rgb:-'],{maxBuffer:6000000});
const rows = [
 [1,'idle',296,370,[160,260,360,460,560,658,758,857]],
 [1,'walk',375,437,[163,263,363,461,561,660,760,859]],
 [1,'run',441,501,[164,264,364,464,565,665,765,866]],
 [1,'seated',506,568,[181,306,433,560,685]],
 [1,'eat',573,632,[168,264,359,452,549,644,739,833]],
 [1,'cook',637,706,[168,243,317,390,463,539,610,683,759,832,905]],
 [0,'idle',724,779,[168,267,367,468,566,665,765,864]],
 [0,'walk',783,832,[168,266,366,466,566,665,765,864]],
 [0,'run',839,891,[168,268,369,468,567,667,767,866]],
 [0,'seated',897,953,[188,314,443,565,686]],
 [0,'eat',958,1011,[166,262,360,456,553,650,744,839]]
];
const settings={idle:[4,-1],walk:[8,-1],run:[12,-1],seated:[4,-1],eat:[8,-1],cook:[8,-1]};
const accepted=new Set(['idle','walk','run','seated','eat','cook']);
fs.mkdirSync(output,{recursive:true});
const frames={}, animations={}, audit=[];
const TILE=96,COLS=10;
const count=rows.reduce((n,r)=>n+r[4].length,0);
const height=Math.ceil(count/COLS)*TILE;
const atlas=Buffer.alloc(COLS*TILE*height*4);
let index=0;
for(const [role,action,top,bottom,centers] of rows) {
 const names=[];
 for(const cx of centers){
  const half=action==='cook'?35:action==='seated'?33:37;
  const w=half*2,h=bottom-top,left=cx-half;
  const visited=new Uint8Array(w*h),stack=[];
  const offset=(x,y)=>((top+y)*1536+left+x)*3;
  const nearBackground=(x,y)=>{
   const i=offset(x,y);
   const c=[rgb[i],rgb[i+1],rgb[i+2]];
   return Math.min(...c)>207 && Math.max(...c)-Math.min(...c)<28;
  };
  const mark=(x,y)=>{if(x<0||x>=w||y<0||y>=h)return;const n=y*w+x;if(!visited[n]&&nearBackground(x,y)){visited[n]=1;stack.push(n);}};
  for(let x=0;x<w;x++){mark(x,0);mark(x,h-1)}
  for(let y=0;y<h;y++){mark(0,y);mark(w-1,y)}
  while(stack.length){const n=stack.pop(),x=n%w,y=Math.floor(n/w);mark(x-1,y);mark(x+1,y);mark(x,y-1);mark(x,y+1);}
  // Keep the main connected silhouette, dropping isolated JPEG specks and guide lines.
  const seen=new Uint8Array(w*h);
  let silhouette=[];
  for(let start=0;start<w*h;start++){
   if(visited[start]||seen[start])continue;
   const part=[start];seen[start]=1;
   for(let i=0;i<part.length;i++){
    const n=part[i],x=n%w,y=Math.floor(n/w);
    for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
     const m=ny*w+nx;
     if(nx<0||nx>=w||ny<0||ny>=h||visited[m]||seen[m])continue;
     seen[m]=1;part.push(m);
    }
   }
   if(part.length>silhouette.length)silhouette=part;
  }
  let x0=w,y0=h,x1=-1,y1=-1;
  for(const n of silhouette){
   const x=n%w,y=Math.floor(n/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(x1<x0)throw new Error('Empty crop '+role+action+cx);
  const name=role+'-'+action+'-'+names.length;
  const rgba=Buffer.alloc(TILE*TILE*4);
  const center=Math.round((x0+x1)/2);
  for(const n of silhouette){
   const x=n%w,y=Math.floor(n/w);
   const dx=48+x-center,dy=88+y-y1;
   const i=offset(x,y), o=(dy*TILE+dx)*4;
   rgba.set([rgb[i],rgb[i+1],rgb[i+2],255],o);
  }
  const tx=index%COLS*TILE,ty=Math.floor(index/COLS)*TILE;
  for(let y=0;y<TILE;y++)rgba.copy(atlas,((ty+y)*COLS*TILE+tx)*4,y*TILE*4,(y+1)*TILE*4);
  frames[name]={frame:{x:tx,y:ty,w:TILE,h:TILE},rotated:false,trimmed:false,sourceSize:{w:TILE,h:TILE},spriteSourceSize:{x:0,y:0,w:TILE,h:TILE}};
  fs.writeFileSync(path.join(output,name+'.png'),execFileSync('magick',['-size','96x96','-depth','8','rgba:-','PNG32:-'],{input:rgba}));
  audit.push({name,source:{x:left,y:top,width:w,height:h},visibleWidth:x1-x0+1,visibleHeight:y1-y0+1,anchor:[48,88]});
  names.push(name);index++;
 }
 if(role===0 && action==='run') {
   // This source row gives the short-haired character a ponytail.
   animations['0-run']={...animations['0-walk'],fps:12};
   continue;
 }
 if(action==='seated') animations[role+'-'+action]={frames:[names[0]],fps:4,repeat:0};
 else if(accepted.has(action)) animations[role+'-'+action]={frames:names,fps:settings[action][0],repeat:settings[action][1]};
}
fs.writeFileSync(path.join(output,'characters.png'),execFileSync('magick',['-size',COLS*TILE+'x'+height,'-depth','8','rgba:-','PNG32:-'],{input:atlas,maxBuffer:4000000}));
for(const [name,json] of Object.entries({'atlas.json':{frames,meta:{image:'characters.png',size:{w:COLS*TILE,h:height},scale:'1'}},'animations.json':{roles:[{id:'soup',scale:1.7},{id:'coach',scale:1.36}],animations},'inventory.json':{source:'3ED66C92-D5F0-4381-9BA0-6267D333B9E1.jpeg',width:1536,height:1024,audit}})){
 fs.writeFileSync(path.join(output,name),JSON.stringify(json,null,2)+'\n');
}
