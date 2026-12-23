const test=require('node:test'),assert=require('assert'),{Game}=require('../server/game');
const start=(mode,a,b)=>{const g=new Game(mode);g.act(0,'ready');g.act(1,'ready');g.act(0,'pick',a);g.act(1,'pick',b);return g;};
test('écrit : tours, secret, délais, victoire à 3',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const g=start('written','Mario','Yoda');
  assert.equal(g.view(0).mine,null);assert(!JSON.stringify(g.view(0)).includes('Yoda'));
  assert.equal(g.act(1,'question','hors tour'),false);
  g.act(0,'question','Vert ?');assert.equal(g.act(0,'question','double'),false);
  g.act(1,'answer','Je ne sais pas');assert.equal(g.turn,0);
  g.act(0,'question','Humain ?');g.act(1,'answer','Non');assert.equal(g.turn,1);
  t.mock.timers.tick(120e3);assert.equal(g.turn,0);
  g.act(0,'question','Petit ?');t.mock.timers.tick(30e3);assert.equal(g.turn,0);assert.equal(g.question,null);
  for(let n=1;n<=3;n++){if(n>1){t.mock.timers.tick(6e3);g.act(0,'pick','Mario');g.act(1,'pick','Yoda');}
    if(g.turn===1)t.mock.timers.tick(120e3);g.act(0,'guess','yoda');assert.equal(g.scores[0],n);}
  assert.equal(g.phase,'over');g.stopAll();});
test('voix : orthographe, confirmation, refus automatique',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const g=start('voice','Tintin','Astérix');
  g.act(0,'guess','Obélix');assert.equal(g.act(0,'confirm',true),false);
  t.mock.timers.tick(30e3);assert.equal(g.guess[0],null);
  g.act(0,'guess','Asterics');g.act(1,'confirm',true);assert.equal(g.scores[0],1);
  t.mock.timers.tick(6e3);assert.equal(g.phase,'pick');
  t.mock.timers.tick(120e3);assert.equal(g.phase,'over');assert.equal(g.winner,null);});
