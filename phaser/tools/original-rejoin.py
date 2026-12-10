"""Make the V6.3.1 gift edition's saved-room rejoin bounded and cancellable."""
from pathlib import Path
import sys
path=Path(sys.argv[1])
s=path.read_text()
start=s.index('const oldMenu=menu;menu=function()')
end=s.index('\n',start)
s=s[:start]+"""const oldMenu=menu;
menu=function(){
  oldMenu();
  let savedRoom;
  try{savedRoom=JSON.parse(localStorage.getItem('soup-room'));}catch{}
  if(!savedRoom||!/^([A-F0-9]{12})$/.test(savedRoom.code)||![0,1].includes(savedRoom.role))return;
  const panel=main.querySelector('.panel');
  const button=document.createElement('button');
  button.textContent='重新加入上次房間';
  panel.append(button);
  button.onclick=async()=>{
    if(busy)return;
    busy=true;
    const token=epoch;
    const status=panel.querySelector('#netstatus');
    const controls=[button,panel.querySelector('#create'),panel.querySelector('#join')];
    controls.forEach(control=>control.disabled=true);
    status.textContent='正在重新加入…';
    let id;
    try{
      const {code:savedCode,role:savedRole}=savedRoom;
      const roomRef=key=>ref(db,'rooms/'+savedCode+'/'+key);
      const resume=async()=>{
        const identity=(await signInAnonymously(auth)).user.uid;
        const member=await get(roomRef(savedRole?'guest':'host'));
        if(member.val()!==identity)throw Error('房間身分已失效，請重新輸入邀請碼。');
        const [state,position]=await Promise.all([get(roomRef('state')),get(roomRef('positions/'+savedRole))]);
        if(!state.exists())throw Error('原房間已不存在。');
        return {identity,position:position.val()};
      };
      const {identity,position}=await Promise.race([resume(),new Promise((_,reject)=>{
        id=setTimeout(()=>reject(Error('重新加入逾時，請重試。')),12000);
      })]);
      if(token!==epoch)return;
      uid=identity;code=savedCode;role=savedRole;window.mapPlayer=role;
      if(position&&Number.isFinite(position.x)&&Number.isFinite(position.y))pos[role]=[position.x,position.y];
      watch();
    }catch(error){if(token===epoch)err(error);}
    finally{clearTimeout(id);if(token===epoch){busy=false;controls.forEach(control=>control.disabled=false);}}
  };
};
"""+s[end:]
path.write_text(s)
