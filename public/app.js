const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let token=null;try{token=sessionStorage.duel}catch{}
const socket=io({auth:c=>c({token})});
let S=null,mode='written',queued=false,chars={},ice=[],pc,stream,end=0,cend=0,chain=Promise.resolve();
const act=(type,value)=>socket.emit('act',{type,value});
const btn=(a,label,go)=>`<button data-a="${a}" class="${go?'go':''}">${label}</button>`;
const list=()=>`<datalist id="all">${Object.values(chars).flat().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
function render(){
  const keep={},focus=document.activeElement?.id;document.querySelectorAll('input,select').forEach(e=>keep[e.id]=e.value);
  let h='';
  if(queued)h=`<h1>DUEL</h1><p class="card">Recherche d’un adversaire…</p>${btn('leave','Annuler')}`;
  else if(!S)h=`<h1>DUEL</h1><p>Devine ton personnage avant ton adversaire.</p><div class="row">${btn('m:written','Mode Écrit',mode==='written')}${btn('m:voice','Mode Voix',mode==='voice')}</div>${btn('queue','Jouer en public',1)}${btn('create','Créer un salon privé')}<input id="code" maxlength="6" placeholder="Code du salon">${btn('join','Rejoindre le salon')}`;
  else if(S.phase==='lobby')h=`<h2>Salle d’attente, mode ${S.mode==='voice'?'Voix':'Écrit'}</h2><div class="card code">${S.code}</div><p>${S.online<2?'Partage ce code avec ton ami.':'Adversaire connecté.'}</p>${S.online>1&&!S.ready[S.you]?btn('ready','Je suis prêt',1):''}${btn('leave','Quitter')}`;
  else{
    const me=S.you,score=`<div class="score"><b>${S.scores[me]}</b><span>Manche ${S.round}<br><i id="time"></i></span><b>${S.scores[1-me]}</b></div>`;
    let body='';
    if(S.phase==='pick')body=S.picked[0]?'<p>En attente de son choix…</p>':`<h2>Choisis le personnage de ton adversaire</h2>${S.mode==='voice'?'<input id="pick" placeholder="N’importe quel personnage" maxlength="80">':`<select id="pick">${Object.entries(chars).map(([k,v])=>`<optgroup label="${k}">${v.map(n=>`<option>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>`}${btn('pick','Valider ce personnage',1)}`;
    else if(S.phase==='play'){
      body=`<p class="card">Ton adversaire doit deviner : <b>${esc(S.theirs)}</b></p>`;
      const q=S.question,mine=S.turn===me;
      if(S.mode==='written'){
        if(q&&q.by!==me)body+=`<p class="card">${esc(q.q)}</p><div class="row">${btn('a:Oui','Oui')}${btn('a:Non','Non')}${btn('a:Je ne sais pas','Je ne sais pas')}</div>`;
        else if(q)body+='<p>En attente de la réponse…</p>';
        else if(mine)body+=`<input id="question" placeholder="Ta question (oui ou non)" maxlength="200">${btn('question','Poser la question',1)}`;
        else body+='<p>Ton adversaire prépare sa question…</p>';
      }
      if(S.mode==='voice'||(mine&&!q))body+=`<input id="guess" list="all" placeholder="Je suis…" maxlength="80">${list()}${S.myGuess?'<p>Proposition envoyée, en attente.</p>':btn('guess','Proposer mon personnage')}`;
      if(S.theirGuess)body+=`<div class="card">Il propose <b>${esc(S.theirGuess)}</b>. Est-ce correct ? <span id="ctime"></span><div class="row">${btn('yes','Correct',1)}${btn('no','Incorrect')}</div></div>`;
    }else{
      body=`<h2>${S.winner===null?'Match annulé':S.winner===me?(S.phase==='over'?'Victoire !':'Manche gagnée !'):(S.phase==='over'?'Défaite':'Manche perdue')}</h2><p>${esc(S.reason||'')}</p>${S.mine?`<p class="card">Ton personnage était <b>${esc(S.mine)}</b><br>Le sien : <b>${esc(S.theirs)}</b></p>`:''}${S.phase==='over'?(S.gone?'':btn('again','Rejouer',1))+btn('leave','Accueil'):''}`;
    }
    h=score+body+S.log.slice().reverse().map(l=>`<div class="card">${l.note?esc(l.note):`${l.by===me?'Toi':'Adversaire'} : ${esc(l.q)}<br><b>${l.a||'…'}</b>`}</div>`).join('')+(S.phase!=='over'?btn('leave','Abandonner'):'');
  }
  $('app').innerHTML=h;
  for(const id in keep)if($(id))$(id).value=keep[id];
  if(focus&&$(focus))$(focus).focus();
  $('voice').hidden=!(S&&S.mode==='voice');tick();
}
function tick(){const f=t=>Math.max(0,Math.ceil((t-performance.now())/1000))+' s';if($('time'))$('time').textContent=end?f(end):'';if($('ctime'))$('ctime').textContent=f(cend);}
setInterval(tick,250);
$('app').onclick=e=>{
  const a=e.target.dataset.a;if(!a)return;const [k,v]=a.split(':');
  if(k==='m'){mode=v;render();}
  else if(k==='queue'||k==='create')socket.emit(k,mode);
  else if(k==='join')socket.emit('join',$('code').value);
  else if(k==='leave'){queued=false;hang(true);socket.emit('leave');}
  else if(k==='a')act('answer',v);
  else if(k==='yes'||k==='no')act('confirm',k==='yes');
  else{act(k,$(k)?.value);if(k==='question'||k==='guess')$(k).value='';}
};
socket.on('session',d=>{token=d.token;try{sessionStorage.duel=token}catch{}chars=d.characters;ice=d.ice;hang();if(stream)setTimeout(()=>socket.emit('mic'),300);});
socket.on('state',s=>{S=s;queued=false;end=s?.left!=null?performance.now()+s.left:0;cend=performance.now()+(s?.confirmLeft||0);if(!s)hang(true);else if(s.gone)hang(true);render();});
socket.on('queued',()=>{S=null;queued=true;render();});
socket.on('oops',m=>alert(m));
function hang(off){pc?.close();pc=null;if(off){stream?.getTracks().forEach(t=>t.stop());stream=null;$('vs').textContent='Micro éteint';}}
$('mic').onclick=async()=>{
  if(stream){const t=stream.getAudioTracks()[0];t.enabled=!t.enabled;$('vs').textContent=t.enabled?'Micro actif':'Micro coupé';return;}
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});$('vs').textContent='En attente du micro adverse…';socket.emit('mic');}
  catch{$('vs').textContent='Micro refusé. Autorise-le dans le navigateur.';}
};
socket.on('rtc-start',async first=>{
  hang();if(!stream)return;pc=new RTCPeerConnection({iceServers:ice});
  stream.getTracks().forEach(t=>pc.addTrack(t,stream));
  pc.ontrack=e=>{$('audio').srcObject=e.streams[0];$('audio').play().catch(()=>{});};
  pc.onicecandidate=e=>e.candidate&&socket.emit('rtc',{c:e.candidate});
  pc.onconnectionstatechange=()=>$('vs').textContent='Voix : '+({connected:'connectée',connecting:'connexion…',failed:'échec (serveur TURN requis ?)'}[pc?.connectionState]||'interrompue');
  if(first){await pc.setLocalDescription();socket.emit('rtc',{d:pc.localDescription});}
});
socket.on('rtc',m=>{chain=chain.then(async()=>{if(!pc||!m)return;
  if(m.c)await pc.addIceCandidate(m.c);
  else{await pc.setRemoteDescription(m.d);if(m.d.type==='offer'){await pc.setLocalDescription();socket.emit('rtc',{d:pc.localDescription});}}}).catch(console.error);});
