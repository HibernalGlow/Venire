const read=async(role,playing)=>{
  for(let i=0;i<80;i++){
    const value=app.texts().find(t=>t.startsWith(role+"|"));
    if(value){
      const [_,id,pos,active,stale]=value.split("|");
      if(stale==="true")throw Error("The old surface still owns a lease");
      if(active===String(playing) && Number(pos)>0.1)return {id,pos:Number(pos)};
    }
    await app.wait(100);
  }
  throw Error("No frames for "+role+" "+JSON.stringify(app.texts()));
};
await app.waitFor("id:surface");
const detail=await read("detail",true);
await app.press("id:surface");
const reader=await read("reader",true);
if(detail.id!==reader.id || reader.pos < detail.pos)throw Error("Lost live decoder");
await app.press("id:pause");
const paused=await read("reader",false);
await app.press("id:surface");
const back=await read("detail",false);
if(back.id!==paused.id || paused.pos!==back.pos)throw Error("Lost paused clock");
console.log(JSON.stringify({detail,reader,paused,back}));
