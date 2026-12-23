const C=require('./characters'),ALL=Object.values(C).flat();
const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const text=s=>typeof s==='string'?s.trim().slice(0,200):'';
const T={pick:120e3,ask:120e3,answer:30e3,confirm:30e3,round:6e3};
class Game{
  constructor(mode,change=()=>{},times=T){Object.assign(this,{mode,change,T:times,phase:'lobby',ready:[false,false],scores:[0,0],round:0,starter:0,log:[],guess:[null,null],picks:[null,null],timers:{}});}
  timer(key,ms,fn){this.stop(key);const t=setTimeout(()=>{delete this.timers[key];fn();this.change();},ms);this.timers[key]={t,end:Date.now()+ms};}
  stop(key){if(this.timers[key]){clearTimeout(this.timers[key].t);delete this.timers[key];}}
  stopAll(){Object.keys(this.timers).forEach(k=>this.stop(k));}
  newRound(){this.stopAll();this.round++;this.phase='pick';this.picks=[null,null];this.guess=[null,null];this.log=[];this.question=null;this.winner=null;
    this.timer('main',this.T.pick,()=>{const [a,b]=this.picks;this.finish(a&&!b?0:b&&!a?1:null,'Temps de sélection dépassé');});}
  ask(turn){this.turn=turn;this.question=null;this.timer('main',this.T.ask,()=>{this.note('Temps de question dépassé');this.ask(1-turn);});}
  note(t){this.log.push({note:t});}
  finish(w,reason){this.stopAll();this.phase='over';this.winner=w;this.reason=reason;}
  win(i){this.stopAll();this.scores[i]++;this.winner=i;if(this.scores[i]>=3)return this.finish(i,'3 points');
    this.phase='round';this.timer('main',this.T.round,()=>{this.starter=1-this.starter;this.newRound();});}
  act(i,type,value){
    const v=text(value),P=this.phase;
    if(type==='ready'&&P==='lobby'){this.ready[i]=true;if(this.ready[0]&&this.ready[1])this.newRound();}
    else if(type==='pick'&&P==='pick'&&!this.picks[i]&&v){
      if(this.mode==='written'&&!ALL.includes(v))return false;
      this.picks[i]=v;
      if(this.picks[0]&&this.picks[1]){this.stopAll();this.phase='play';if(this.mode==='written')this.ask(this.starter);}}
    else if(type==='question'&&P==='play'&&this.mode==='written'&&this.turn===i&&!this.question&&!this.guess[i]&&v){
      this.question={by:i,q:v,a:null};this.log.push(this.question);
      this.timer('main',this.T.answer,()=>{this.question.a='Pas de réponse';this.ask(i);});}
    else if(type==='answer'&&P==='play'&&this.question&&this.question.by===1-i&&['Oui','Non','Je ne sais pas'].includes(v)){
      this.question.a=v;this.ask(v==='Je ne sais pas'?1-i:i);}
    else if(type==='guess'&&P==='play'&&v&&!this.guess[i]){
      const target=this.picks[1-i],ok=norm(v)===norm(target);
      if(this.mode==='written'){
        if(this.turn!==i||this.question)return false;
        if(ok)this.win(i);else{this.note('Mauvaise proposition : '+v);this.ask(1-i);}}
      else if(ok)this.win(i);
      else{this.guess[i]=v;this.timer('g'+i,this.T.confirm,()=>{this.guess[i]=null;});}}
    else if(type==='confirm'&&P==='play'&&this.guess[1-i]){
      this.stop('g'+(1-i));this.guess[1-i]=null;if(value===true)this.win(1-i);}
    else if(type==='again'&&P==='over'&&!this.gone){this.phase='lobby';this.ready=[false,false];this.ready[i]=true;this.scores=[0,0];this.round=0;}
    else return false;
    return true;
  }
  view(i){const o=1-i,left=k=>this.timers[k]?this.timers[k].end-Date.now():null,open=this.phase==='round'||this.phase==='over';
    return{you:i,mode:this.mode,phase:this.phase,scores:this.scores,round:this.round,ready:this.ready,picked:[!!this.picks[i],!!this.picks[o]],
      theirs:this.picks[i],mine:open?this.picks[o]:null,turn:this.turn,question:this.question,log:this.log,
      myGuess:this.guess[i],theirGuess:this.guess[o],winner:this.winner,reason:this.reason,left:left('main'),confirmLeft:left('g'+o),gone:!!this.gone};}
}
module.exports={Game,norm,T};
