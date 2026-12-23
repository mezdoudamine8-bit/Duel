const express=require('express'),http=require('http'),path=require('path'),crypto=require('crypto'),{Server}=require('socket.io');
const {Game,T}=require('./game'),characters=require('./characters');
function create({times=T,grace=15000}={}){
  const app=express(),server=http.createServer(app),io=new Server(server,{maxHttpBufferSize:3e4});
  app.use(express.static(path.join(__dirname,'../public')));
  const rooms=new Map(),sessions=new Map(),queue={voice:null,written:null};
  const ice=[{urls:'stun:stun.l.google.com:19302'}];
  if(process.env.TURN_URL)ice.push({urls:process.env.TURN_URL.split(','),username:process.env.TURN_USERNAME,credential:process.env.TURN_CREDENTIAL});
  const send=(s,ev,d)=>s&&s.socket&&s.socket.emit(ev,d);
  const sync=r=>r.players.forEach((s,i)=>send(s,'state',r.game&&{...r.game.view(i),code:r.code,online:r.players.length}));
  function room(mode,pub){let code;do code=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');while(rooms.has(code));
    const r={code,pub,players:[],mic:[]};r.game=new Game(mode,()=>sync(r),times);rooms.set(code,r);return r;}
  function join(r,s){s.room=r;s.i=r.players.push(s)-1;sync(r);}
  function leave(s){
    for(const m in queue)if(queue[m]===s)queue[m]=null;
    const r=s.room;if(!r)return;s.room=null;clearTimeout(s.timeout);
    const other=r.players.find(p=>p!==s&&p.room===r);
    if(!other){r.game.stopAll();rooms.delete(r.code);return;}
    if(r.game.phase==='lobby'&&!r.game.round){r.players=[other];other.i=0;r.game.ready=[false,false];}
    else{r.game.gone=true;if(r.game.phase!=='over')r.game.finish(other.i,'L’adversaire a quitté la partie');}
    sync(r);
  }
  io.on('connection',socket=>{
    let s=sessions.get(socket.handshake.auth.token);
    if(s){clearTimeout(s.timeout);if(s.socket)s.socket.disconnect();}
    else{s={token:crypto.randomUUID()};sessions.set(s.token,s);}
    s.socket=socket;
    socket.emit('session',{token:s.token,ice,characters});
    if(s.room){s.room.mic=[];sync(s.room);}else socket.emit('state',null);
    let count=0;const reset=setInterval(()=>count=0,1000);
    socket.use((_,next)=>{if(++count<=40)next();});
    const mode=m=>m==='voice'?'voice':'written';
    socket.on('create',m=>{leave(s);join(room(mode(m),false),s);});
    socket.on('join',code=>{const r=rooms.get(String(code).toUpperCase().trim());
      if(!r||r.pub||r.players.length>1||r===s.room||r.game.gone)return socket.emit('oops','Salon introuvable ou complet.');
      leave(s);join(r,s);});
    socket.on('queue',m=>{m=mode(m);leave(s);const o=queue[m];
      if(o&&o!==s&&o.socket?.connected){queue[m]=null;const r=room(m,true);join(r,o);join(r,s);}else{queue[m]=s;socket.emit('queued');}});
    socket.on('leave',()=>{leave(s);socket.emit('state',null);});
    socket.on('act',d=>{const r=s.room;if(r&&r.players.length===2&&d&&r.game.act(s.i,d.type,d.value))sync(r);});
    socket.on('mic',()=>{const r=s.room;if(!r||r.game.mode!=='voice')return;r.mic[s.i]=true;
      if(r.mic[0]&&r.mic[1]){r.mic=[];r.players.forEach(p=>send(p,'rtc-start',p.i===0));}});
    socket.on('rtc',d=>{const r=s.room;if(r)send(r.players[1-s.i],'rtc',d);});
    socket.on('disconnect',()=>{clearInterval(reset);if(s.socket!==socket)return;s.socket=null;
      for(const m in queue)if(queue[m]===s)queue[m]=null;
      s.timeout=setTimeout(()=>{leave(s);sessions.delete(s.token);},grace);});
  });
  return{server,io,rooms};
}
module.exports=create;
if(require.main===module)create().server.listen(process.env.PORT||3000,()=>console.log('DUEL sur le port '+(process.env.PORT||3000)));
