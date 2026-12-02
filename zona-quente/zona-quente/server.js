const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000;
const srv=http.createServer((q,s)=>fs.readFile(path.join(__dirname,'index.html'),(e,d)=>{
  s.writeHead(e?500:200,{'Content-Type':'text/html; charset=utf-8'});s.end(e?'erro':d)}));
const wss=new WebSocketServer({server:srv}),pl=new Map();let nid=1;
const send=(ws,o)=>ws.readyState===1&&ws.send(JSON.stringify(o));
const sp=()=>({x:(Math.random()-.5)*70,z:(Math.random()-.5)*70});
wss.on('connection',ws=>{
  const p={id:nid,name:'Jogador '+nid++,x:0,y:0,z:0,yaw:0,hp:100,k:0,d:0,dead:false};
  Object.assign(p,sp());pl.set(ws,p);send(ws,{t:'init',id:p.id,x:p.x,z:p.z});
  ws.on('message',m=>{let d;try{d=JSON.parse(m)}catch{return}
    if(d.t==='s'&&!p.dead){p.x=+d.x||0;p.y=+d.y||0;p.z=+d.z||0;p.yaw=+d.yaw||0}
    if(d.t==='n'&&d.name)p.name=String(d.name).slice(0,14);
    if(d.t==='h'&&!p.dead){
      const tw=[...pl.keys()].find(w=>pl.get(w).id===d.id);if(!tw)return;
      const v=pl.get(tw);if(v.dead||v===p)return;
      v.hp-=Math.min(100,Math.max(0,+d.dmg||0));send(tw,{t:'hurt',hp:Math.max(0,v.hp)});
      if(v.hp<=0){v.dead=true;v.d++;p.k++;
        pl.forEach((_,w)=>send(w,{t:'kill',k:p.name,v:v.name,head:!!d.head}));
        setTimeout(()=>{if(!pl.has(tw))return;Object.assign(v,sp(),{hp:100,dead:false});send(tw,{t:'respawn',x:v.x,z:v.z})},3000)}
    }});
  ws.on('close',()=>pl.delete(ws));
});
setInterval(()=>{const l=[...pl.values()].map(({id,name,x,y,z,yaw,hp,k,d})=>({id,name,x,y,z,yaw,hp,k,d}));
  wss.clients.forEach(c=>send(c,{t:'u',p:l}))},50);
srv.listen(PORT,()=>console.log('Jogo em http://localhost:'+PORT));
