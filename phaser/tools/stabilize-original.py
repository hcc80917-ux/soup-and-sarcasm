"""Patch the gift playtest copy of the original HTML."""
from pathlib import Path
import re
import sys
path=Path(sys.argv[1])
s=path.read_text()
s=re.sub(r'<aside style="position:sticky;top:0;z-index:2000.*?</aside>', '', s, count=1)
start=s.index('let initializeApp,getAuth,')
end=s.index('const config=',start)
s=s[:start]+"""import {initializeApp,getAuth,signInAnonymously,getDatabase,ref,set,get,onValue,update,runTransaction,connectAuthEmulator,connectDatabaseEmulator} from './firebase-original.js';
"""+s[end:]
s=s.replace('const app=initializeApp(config),auth=getAuth(app),db=getDatabase(app);',"""const testRoom=['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('room-test');
const app=initializeApp(testRoom ? {apiKey:'demo-original',projectId:'demo-soup',authDomain:'demo-soup.firebaseapp.com',databaseURL:'https://demo-soup-default-rtdb.firebaseio.com'} : config),auth=getAuth(app),db=getDatabase(app);
if(testRoom){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectDatabaseEmulator(db,'127.0.0.1',9000);}
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();held.clear();}});
""")
start=s.index('async function connect(host)')
end=s.index('\nfunction watch()',start)
s=s[:start]+"""async function connect(host){
  if(busy)return;
  const token=epoch;
  const status=document.getElementById('netstatus');
  const wanted=host?'':document.getElementById('joincode').value.trim().toUpperCase();
  if(!host&&!/^[A-F0-9]{12}$/.test(wanted)){status.textContent='請輸入 12 位邀請碼。';return;}
  busy=true;
  const actions=[document.getElementById('create'),document.getElementById('join')];
  actions.forEach(button=>button.disabled=true);
  status.textContent=host?'正在建立房間…':'正在加入房間…';
  const timed=async promise=>{
    let timer;
    try{return await Promise.race([promise,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('連線逾時，請重試。')),12000);
    })]);}
    finally{clearTimeout(timer);}
  };
  try{
    uid=(await timed(signInAnonymously(auth))).user.uid;
    if(token!==epoch)return;
    const nextCode=host?Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase():wanted;
    const roomPath=(key)=>ref(db,'rooms/'+nextCode+'/'+key);
    if(host){
      await timed(set(roomPath('host'),uid));
      if(token!==epoch)return;
      await timed(set(roomPath('state'),{screen:'map',round:crypto.randomUUID(),q:0}));
    }else{
      try{await timed(set(roomPath('guest'),uid));}
      catch(error){const guest=await timed(get(roomPath('guest')));if(guest.val()!==uid)throw error;}
      const state=await timed(get(roomPath('state')));
      if(!state.exists())throw Error('找不到這個房間，請確認邀請碼。');
    }
    if(token!==epoch)return;
    code=nextCode;role=host?0:1;window.mapPlayer=role;pos=[[29,60],[60,65]];
    try{localStorage.setItem('soup-room',JSON.stringify({code,role}));}catch{}
    watch();
  }catch(error){if(token===epoch)err(error);}
  finally{
    if(token===epoch){busy=false;actions.forEach(button=>button.disabled=false);}
  }
}
"""+s[end:]
s=s.replace("const f=motion65[kind][role];let start", "const f=kind==='run'&&role===0?Array.from({length:8},(_,i)=>'./soup-short-hair/0-walk-'+i+'.png'):motion65[kind][role];let start")
s=s.replace("let d=stage65(host,key);roles.forEach", "let d=stage65(host,key);if(key==='廚房'||key==='吃飽')return d;roles.forEach")

path.write_text(s)

# Keep the map, with an alternate accessible route to existing solo locations.
s=path.read_text()
needle="c.append(b)}}}\nshow=function(p)"
replacement="""c.append(b);
if(!code&&!main.querySelector('#giftDestinations')){
  const list=document.createElement('details');
  list.id='giftDestinations';
  const title=document.createElement('summary');
  title.textContent='直接選擇地點';
  list.append(title);
  const buttons=document.createElement('div');
  buttons.style.cssText='display:flex;flex-wrap:wrap;gap:8px;padding:8px 0';
  places.forEach(([name],index)=>{
    const stop=document.createElement('button');
    stop.type='button';stop.textContent=name;stop.onclick=()=>enter(index);
    buttons.append(stop);
  });
  list.append(buttons);main.append(list);
}
}}}
show=function(p)"""
assert s.count(needle)==1
path.write_text(s.replace(needle,replacement,1))
