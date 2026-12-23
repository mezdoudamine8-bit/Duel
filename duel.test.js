const test=require('node:test'),assert=require('assert'),io=require('socket.io-client'),create=require('../server');
const wait=(c,fn)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('timeout')),3000);const check=()=>{if(c.s&&fn(c.s)){clearTimeout(t);c.off('state',check);res(c.s);}};c.on('state',check);check();});
async function setup(mode,opts){const app=create(opts);await new Promise(r=>app.server.listen(0,r));
  const url='http://localhost:'+app.server.address().port,[a,b]=[0,1].map(()=>{const c=io(url,{transports:['websocket'],forceNew:true});c.on('state',s=>c.s=s);return c;});
  a.emit('create',mode);const {code}=await wait(a,s=>s.code);b.emit('join',code);await wait(a,s=>s.online===2);
  const act=(c,type,value)=>c.emit('act',{type,value});act(a,'ready');act(b,'ready');await wait(a,s=>s.phase==='pick');await wait(b,s=>s.phase==='pick');
  return{a,b,act,close:()=>{a.close();b.close();app.rooms.forEach(r=>r.game.stopAll());app.io.close();setTimeout(()=>process.exit(process.exitCode||0),500).unref();}};}
const fast={pick:2000,ask:2000,answer:2000,confirm:2000,round:30};
test('écrit : secret caché, questions, match en 3 points',async()=>{
  const {a,b,act,close}=await setup('written',{times:fast});
  for(let n=1;n<=3;n++){await wait(a,s=>s.phase==='pick'&&s.round===n);await wait(b,s=>s.round===n);
    act(a,'pick','Mario');act(b,'pick','Yoda');const s=await wait(a,s=>s.phase==='play');await wait(b,s=>s.phase==='play');
    assert.equal(s.mine,null);assert(!JSON.stringify(s).includes('Yoda'));
    if(s.turn===1){act(b,'question','Humain ?');await wait(a,s=>s.question);act(a,'answer','Non');await wait(a,s=>s.turn===0&&!s.question);}
    act(a,'question','Es-tu vert ?');await wait(b,s=>s.question?.by===0);act(b,'answer','Je ne sais pas');
    await wait(a,s=>!s.question&&s.turn===0&&s.log.some(l=>l.a==='Je ne sais pas'));
    act(a,'guess','yoda');await wait(a,s=>s.scores[0]===n);}
  assert.equal((await wait(b,s=>s.phase==='over')).winner,0);close();});
test('voix : confirmation puis forfait sur déconnexion',async()=>{
  const {a,b,act,close}=await setup('voice',{times:fast,grace:50});
  act(a,'pick','Tintin');act(b,'pick','Astérix');await wait(a,s=>s.phase==='play');await wait(b,s=>s.phase==='play');
  act(a,'guess','Asterix le Gaulois');await wait(b,s=>s.theirGuess);act(b,'confirm',true);await wait(a,s=>s.scores[0]===1);
  b.close();const s=await wait(a,s=>s.phase==='over');assert.equal(s.winner,0);assert(s.gone);close();});
