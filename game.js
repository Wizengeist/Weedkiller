(() => {
  const $ = (s) => document.querySelector(s);
  const titleScreen = $('#title-screen'), gameScreen = $('#game-screen'), battleView = $('#battle-view'), mapView = $('#map-view'), overlay = $('#overlay');
  const CARD_DATA = {
    jab:{name:'Thorn Jab',cost:1,kind:'ATTACK',desc:'Deal 6 damage.',damage:6,art:'slash'},
    guard:{name:'Wild Guard',cost:1,kind:'SKILL',desc:'Gain 5 block.',block:5,art:'guard'},
    snare:{name:'Briar Snare',cost:1,kind:'ATTACK',desc:'Deal 4 damage. Weaken.',damage:4,weaken:1,art:'magic'},
    seed:{name:'Seed Burst',cost:1,kind:'ATTACK',desc:'Deal 4 damage. Draw 1 card.',damage:4,draw:1,art:'heal'},
    overgrowth:{name:'Overgrowth',cost:2,kind:'ATTACK',desc:'Deal 10 damage.',damage:10,art:'slash'},
    thorns:{name:'Thornskin',cost:1,kind:'SKILL',desc:'Gain 4 block. +2 thorns.',block:4,thorns:2,art:'guard'},
    sap:{name:'Sip the Sap',cost:0,kind:'SKILL',desc:'Heal 3 vitality.',heal:3,art:'heal'},
    wildfire:{name:'Wildfire',cost:2,kind:'ATTACK',desc:'Deal 8 damage. Draw 1.',damage:8,draw:1,art:'skull'},
    bloom:{name:'Blood Bloom',cost:1,kind:'ATTACK',desc:'Deal 5 damage. Heal 2.',damage:5,heal:2,art:'magic'},
    root:{name:'Rootbound',cost:1,kind:'SKILL',desc:'Gain 8 block.',block:8,art:'guard'},
    howl:{name:'Wolfish Howl',cost:1,kind:'SKILL',desc:'Weaken foe. Draw 1.',weaken:1,draw:1,art:'skull'},
    ruin:{name:'Ruin the Machine',cost:2,kind:'ATTACK',desc:'Deal 14 damage.',damage:14,art:'slash'}
  };
  const ENEMIES = [
    {name:'BRAMBLE HOUND',kind:'hound',hp:30,attack:7,flavor:'A thorn-mouthed thing lunges from the grass.'},
    {name:'IRON BLOSSOM',kind:'bloom',hp:34,attack:6,flavor:'A flower blooms where nothing should grow.'},
    {name:'TIN SOLDIER',kind:'soldier',hp:38,attack:8,flavor:'The old world still knows how to march.'},
    {name:'MOSS-EATEN WOLF',kind:'wolf',hp:33,attack:7,flavor:'It bares its teeth. You bare yours.'},
    {name:'THE GARDENER',kind:'boss',hp:86,attack:10,flavor:'The hand that pruned this world comes for you.'}
  ];
  const RELICS = [
    {name:'Thorn Heart',icon:'♥',desc:'Your first attack each fight deals +3 damage.',id:'thorn'},
    {name:'Cracked Bell',icon:'◈',desc:'Start each fight with 3 block.',id:'bell'},
    {name:'Moth Wing',icon:'✧',desc:'Draw one extra card at the start of each fight.',id:'moth'},
    {name:'Rusty Locket',icon:'✿',desc:'At each new floor, recover 3 vitality.',id:'locket'}
  ];
  let S;
  const rand = (n) => Math.floor(Math.random()*n);
  const shuffle = (a) => { for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a; };
  const say = (text) => { $('#combat-log').textContent=text; };
  function freshState(){
    S={hp:70,maxHp:70,gold:35,floor:0,visited:[],available:[],deck:['jab','jab','jab','jab','guard','guard','guard','guard','snare','seed'],hand:[],draw:[],discard:[],energy:3,maxEnergy:3,block:0,thorns:0,weak:0,enemy:null,turn:1,relics:[],node:null,firstAttack:true,phase:'map',sound:true};
    S.available=[0,1,2].map(c=>({f:0,c}));
  }
  function startRun(){freshState();titleScreen.classList.add('hidden');gameScreen.classList.remove('hidden');renderMap();}
  function renderStats(){
    $('#hp-text').textContent=`${S.hp} / ${S.maxHp}`;$('#hp-meter').style.width=`${Math.max(0,S.hp/S.maxHp*100)}%`;
    $('#gold-text').textContent=S.gold;$('#floor-text').textContent=`${String(Math.min(S.floor+1,9)).padStart(2,'0')} / 09`;
    $('#act-label').textContent=S.floor<3?'ACT I · THE GREENING':S.floor<6?'ACT II · IRONROOT':'ACT III · THE WILDING';
    $('#relic-display').textContent=S.relics.length?S.relics.map(r=>`${r.icon} ${r.name.toUpperCase()}`).join('  ·  '):'NO RELICS YET';
  }
  const FLOOR_TYPES=[['skirmish','event','skirmish'],['skirmish','rest','elite'],['event','skirmish','skirmish'],['elite','rest','skirmish'],['skirmish','event','elite'],['rest','elite','skirmish'],['elite','event','skirmish'],['skirmish','elite','rest'],['boss','boss','boss']];
  const TYPE_INFO={skirmish:['⚔','SKIRMISH'],elite:['☠','ELITE'],event:['✧','WILD'],rest:['⌂','GROVE'],boss:['✹','BOSS']};
  function renderMap(){
    S.phase='map';battleView.classList.add('hidden');mapView.classList.remove('hidden');overlay.classList.add('hidden');renderStats();
    const nodes=[];for(let f=0;f<9;f++){for(let c=0;c<3;c++){nodes.push({f,c,type:FLOOR_TYPES[f][c]});}}
    const completed=new Set(S.visited.map(n=>`${n.f}-${n.c}`));
    let connections='';
    for(let f=0;f<8;f++)for(let c=0;c<3;c++){for(let d=0;d<3;d++)if(Math.abs(c-d)<=1){const x1=(c*33.33+16.66),y1=(f*20+10),x2=(d*33.33+16.66),y2=((f+1)*20+10);connections+=`<line x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"/>`;}}
    let nodeHTML=nodes.map(n=>{const key=`${n.f}-${n.c}`,info=TYPE_INFO[n.type],done=completed.has(key),available=S.available.some(a=>a.f===n.f&&a.c===n.c),current=S.visited.at(-1)?.f===n.f&&S.visited.at(-1)?.c===n.c;return `<button class="map-node ${available?'available':''} ${done?'done':''} ${current?'current':''} ${n.type==='boss'?'boss':''}" style="grid-column:${n.c*3+2};grid-row:${n.f+1}" data-floor="${n.f}" data-col="${n.c}" ${available?'':'disabled'} aria-label="Floor ${n.f+1}: ${info[1]}"><span class="node-icon">${info[0]}</span><small>${info[1]}</small></button>`;}).join('');
    mapView.innerHTML=`<div class="map-title"><div><p>THE OLD ROAD GROWS OVER</p><h2>Choose your path.</h2></div><p>FLOOR ${String(Math.min(S.floor+1,9)).padStart(2,'0')} OF 09</p></div><div class="map-grid"><svg class="map-lines" viewBox="0 0 100 180" preserveAspectRatio="none">${connections}</svg>${nodeHTML}</div><div class="map-legend"><span>YOUR WAY</span><span>AVAILABLE</span><span>THE GARDENER</span></div>`;
    mapView.querySelectorAll('.map-node.available').forEach(btn=>btn.addEventListener('click',()=>selectNode(+btn.dataset.floor,+btn.dataset.col)));
  }
  function selectNode(f,c){S.floor=f;S.node={f,c,type:FLOOR_TYPES[f][c]};if(S.relics.some(r=>r.id==='locket')&&f>0){S.hp=Math.min(S.maxHp,S.hp+3);}
    if(S.node.type==='event')return showEvent();if(S.node.type==='rest')return showRest();startBattle(S.node.type==='elite'?'elite':S.node.type==='boss'?'boss':'normal');}
  function enemyMarkup(e){
    const spriteParts={
      hound:`<div class="enemy-spikes"></div><div class="enemy-head"></div><div class="enemy-eye"></div><div class="enemy-body"></div><div class="enemy-roots"></div><div class="enemy-extra hound-tail"></div><div class="enemy-extra hound-fangs"></div>`,
      bloom:`<div class="enemy-spikes"></div><div class="enemy-head"></div><div class="enemy-eye"></div><div class="enemy-body"></div><div class="enemy-roots"></div><div class="enemy-extra bloom-petals"></div><div class="enemy-extra bloom-leaf"></div>`,
      soldier:`<div class="enemy-spikes"></div><div class="enemy-head"></div><div class="enemy-eye"></div><div class="enemy-body"></div><div class="enemy-roots"></div><div class="enemy-extra soldier-helm"></div><div class="enemy-extra soldier-sword"></div>`,
      wolf:`<div class="enemy-spikes"></div><div class="enemy-head"></div><div class="enemy-eye"></div><div class="enemy-body"></div><div class="enemy-roots"></div><div class="enemy-extra wolf-tail"></div><div class="enemy-extra wolf-fangs"></div>`,
      boss:`<div class="enemy-spikes"></div><div class="enemy-head"></div><div class="enemy-eye"></div><div class="enemy-body"></div><div class="enemy-roots"></div><div class="enemy-extra boss-crown"></div><div class="enemy-extra boss-shears"></div>`
    };
    return `<div class="enemy-widget"><div class="enemy-name">${e.name}</div><div class="enemy-hp"><i style="width:${e.hp/e.maxHp*100}%"></i></div><div class="enemy-intent">${e.intent==='attack'?`⚔ ${e.nextDamage} DAMAGE` :e.intent==='guard'?'◈ GAINING 5 BLOCK':'✦ GATHERING STRENGTH'}</div>${e.block?`<div class="enemy-shield">◈ ${e.block} BLOCK</div>`:''}</div><div class="enemy ${e.kind}" role="img" aria-label="${e.name}">${spriteParts[e.kind]||spriteParts.hound}</div>`;
  }
  function startBattle(difficulty){
    const base= difficulty==='boss'?ENEMIES[4]:ENEMIES[rand(4)];const scale=difficulty==='elite'?1.5:1;
    S.enemy={...base,hp:Math.round(base.hp*scale),maxHp:Math.round(base.hp*scale),block:0,weak:0,intent:'attack',nextDamage:Math.round(base.attack*scale),difficulty};
    S.hand=[];S.discard=[];S.draw=shuffle([...S.deck]);S.block=S.relics.some(r=>r.id==='bell')?3:0;S.thorns=0;S.weak=0;S.energy=S.maxEnergy;S.turn=1;S.firstAttack=true;S.phase='battle';
    if(S.relics.some(r=>r.id==='moth'))drawCards(1);drawCards(5);battleView.classList.remove('hidden');mapView.classList.add('hidden');overlay.classList.add('hidden');$('#encounter-label').textContent=`${difficulty==='boss'?'THE LAST GARDENER':difficulty==='elite'?'DANGEROUS GROUND':'WILDING GROUND'} · ${String(S.floor+1).padStart(2,'0')}`;say(base.flavor);renderBattle();
  }
  function drawCards(n){for(let i=0;i<n;i++){if(!S.draw.length){if(!S.discard.length)break;S.draw=shuffle(S.discard);S.discard=[];}S.hand.push(S.draw.pop());}}
  function renderBattle(){
    renderStats();$('#enemy-area').innerHTML=S.enemy?enemyMarkup(S.enemy):'';$('#turn-label').innerHTML=`YOUR TURN <b>${String(S.turn).padStart(2,'0')}</b>`;
    $('#energy-text').textContent=`${S.energy} / ${S.maxEnergy}`;$('#energy-pips').innerHTML=Array.from({length:S.maxEnergy},(_,i)=>`<i class="energy-pip ${i>=S.energy?'empty':''}"></i>`).join('');
    $('#hand-count').textContent=S.hand.length;$('#draw-count').textContent=S.draw.length;$('#discard-count').textContent=S.discard.length;
    $('#block-badge').classList.toggle('hidden',!S.block);$('#block-badge').textContent=`◈ ${S.block}`;
    $('#intent-text').textContent=S.enemy?.intent==='attack'?`${S.enemy.name} is readying a ${S.enemy.nextDamage} damage strike.`:S.enemy?.intent==='guard'?`${S.enemy.name} is bracing behind a thorny guard.`:`${S.enemy?.name||'The foe'} gathers a strange power.`;
    $('#hand').innerHTML=S.hand.map((id,i)=>{const c=CARD_DATA[id],disabled=S.energy<c.cost;return `<div class="card ${disabled?'unplayable':''}" data-index="${i}" tabindex="0" role="button" aria-label="${c.name}, cost ${c.cost}. ${c.desc}"><span class="card-cost">${c.cost}</span><div class="card-art ${c.art}">${c.damage?'<i class="art-slash"></i>':''}</div><div class="card-name">${c.name}</div><div class="card-desc">${c.desc}</div><div class="card-type">${c.kind}</div></div>`;}).join('');
    $('#hand').querySelectorAll('.card').forEach(card=>{card.addEventListener('click',()=>playCard(+card.dataset.index));card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();playCard(+card.dataset.index);}});});
    $('#end-turn').disabled=!S.enemy;$('#end-turn').textContent='END TURN →';
  }
  function animateCombat(target,cls){const el=target==='player'?document.querySelector('.player-sprite'):document.querySelector('.enemy-area .enemy');if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),520);}
  function playCard(i){if(S.phase!=='battle'||!S.hand[i])return;const id=S.hand[i],c=CARD_DATA[id];if(S.energy<c.cost){say('Not enough wild energy.');return;}S.energy-=c.cost;S.hand.splice(i,1);S.discard.push(id);
    if(c.damage){animateCombat('player','player-attacking');let dmg=c.damage;if(S.firstAttack&&S.relics.some(r=>r.id==='thorn')){dmg+=3;S.firstAttack=false;say('The Thorn Heart answers. +3 damage!');}else if(S.firstAttack)S.firstAttack=false;if(S.enemy.weak)dmg=Math.ceil(dmg*.75);const hit=Math.max(0,dmg-S.enemy.block);S.enemy.block=Math.max(0,S.enemy.block-dmg);S.enemy.hp-=hit;say(`${c.name} strikes for ${hit} damage.`);fx(150,0.06);setTimeout(()=>animateCombat('enemy','enemy-hit'),120);}
    if(c.block){S.block+=c.block;say(`${c.name}: +${c.block} block.`);}if(c.thorns)S.thorns+=c.thorns;if(c.weaken){S.enemy.weak=Math.max(S.enemy.weak,c.weaken);say(`${c.name}: the foe is weakened.`);}if(c.heal)S.hp=Math.min(S.maxHp,S.hp+c.heal);if(c.draw)drawCards(c.draw);
    if(S.enemy.hp<=0){S.enemy.hp=0;renderBattle();return winBattle();}renderBattle();
  }
  function endTurn(){if(S.phase!=='battle'||!S.enemy)return;S.discard.push(...S.hand);S.hand=[];const e=S.enemy;
    if(e.intent==='attack'){animateCombat('enemy','enemy-attacking');let dmg=e.nextDamage;if(S.weak)dmg=Math.ceil(dmg*.75);const blocked=Math.min(S.block,dmg);S.block-=blocked;let incoming=dmg-blocked;const thornBlock=Math.min(S.thorns,incoming);if(thornBlock){incoming-=thornBlock;e.hp-=thornBlock;say(`Thorns return ${thornBlock} damage!`);}if(incoming>0){S.hp-=incoming;setTimeout(()=>animateCombat('player','player-hit'),150);say(`${e.name} hits you for ${incoming}.`);}else if(!thornBlock)say(`You block ${dmg} damage.`);fx(95,.1);
    }else if(e.intent==='guard'){e.block+=5;say(`${e.name} gains 5 block.`);}else{e.nextDamage+=3;say(`${e.name} grows more dangerous.`);}
    if(S.hp<=0){S.hp=0;renderStats();return gameOver(false);}if(e.hp<=0)return winBattle();
    S.block=0;S.weak=Math.max(0,S.weak-1);e.weak=Math.max(0,e.weak-1);S.energy=S.maxEnergy;S.turn++;
    const cycle=S.turn%3;e.intent=cycle===0?'guard':'attack';e.nextDamage=e.intent==='attack'?Math.max(1,Math.round(e.attack*(e.difficulty==='elite'?1.5:1))+(S.turn>3?Math.floor((S.turn-2)/2):0)):e.nextDamage;
    drawCards(5);renderBattle();
  }
  const REWARD_CARDS=['overgrowth','thorns','sap','wildfire','bloom','root','howl','ruin'];
  function cardMarkup(id,cls=''){const c=CARD_DATA[id];return `<div class="card reward-card ${cls}" data-card="${id}"><span class="card-cost">${c.cost}</span><div class="card-art ${c.art}">${c.damage?'<i class="art-slash"></i>':''}</div><div class="card-name">${c.name}</div><div class="card-desc">${c.desc}</div><div class="card-type">${c.kind}</div></div>`;}
  function showModal(content){overlay.innerHTML=`<div class="modal">${content}</div>`;overlay.classList.remove('hidden');}
  function winBattle(){if(S.phase!=='battle')return;S.phase='reward';S.gold+=S.node.type==='elite'?30:S.node.type==='boss'?50:12;const options=shuffle([...REWARD_CARDS]).slice(0,3);let relic=S.node.type==='elite'||S.node.type==='boss'?randomRelic():null;
    showModal(`<div class="modal-kicker">✳ THE THICKET FALLS QUIET</div><h2>${S.node.type==='boss'?'THE GARDENER IS GONE':'A little more wild'}</h2><p>You gather <b>${S.node.type==='elite'?30:S.node.type==='boss'?50:12} scrap</b> from the wreckage. Choose a new card for your deck, or leave it be.</p>${relic?`<div class="relic-chip">${relic.icon} ${relic.name} — ${relic.desc}</div>`:''}<div class="reward-cards">${options.map(id=>cardMarkup(id)).join('')}</div><div class="modal-actions"><button class="modal-button secondary" id="skip-reward">LEAVE IT</button></div>`);
    overlay.querySelectorAll('.reward-card').forEach(card=>card.addEventListener('click',()=>{S.deck.push(card.dataset.card);finishReward(relic);}));$('#skip-reward').addEventListener('click',()=>finishReward(relic));
  }
  function randomRelic(){const available=RELICS.filter(r=>!S.relics.some(x=>x.id===r.id));if(!available.length)return null;return available[rand(available.length)];}
  function finishReward(relic){if(relic&&!S.relics.some(r=>r.id===relic.id))S.relics.push(relic);overlay.classList.add('hidden');if(S.node.type==='boss')return gameOver(true);advanceMap();}
  function advanceMap(){S.visited.push(S.node);if(S.floor>=8){return gameOver(true);}S.floor++;const prev=S.node.c;S.available=[0,1,2].filter(c=>Math.abs(c-prev)<=1).map(c=>({f:S.floor,c}));renderMap();}
  function showEvent(){S.phase='event';mapView.classList.add('hidden');showModal(`<div class="modal-kicker">✧ A PLACE LEFT UNPRUNED</div><h2>The Singing Root</h2><p>A root as wide as a bridge winds through the clearing. Beneath its bark: a soft, familiar heartbeat. It offers you a choice.</p><button class="event-choice" data-choice="heal">Listen to the root.<small>Restore 14 vitality. Something stirs beneath the soil.</small></button><button class="event-choice" data-choice="gold">Take what the old world left behind.<small>Gain 26 scrap. The root goes quiet.</small></button><button class="event-choice" data-choice="card">Leave an offering of blood.<small>Lose 5 vitality. Add a powerful card to your deck.</small></button>`);overlay.querySelectorAll('.event-choice').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.choice==='heal')S.hp=Math.min(S.maxHp,S.hp+14);if(b.dataset.choice==='gold')S.gold+=26;if(b.dataset.choice==='card'){S.hp=Math.max(1,S.hp-5);S.deck.push('ruin');}overlay.classList.add('hidden');S.visited.push(S.node);if(S.floor>=8)return gameOver(true);S.floor++;const p=S.node.c;S.available=[0,1,2].filter(c=>Math.abs(c-p)<=1).map(c=>({f:S.floor,c}));renderMap();}));}
  function showRest(){S.phase='rest';mapView.classList.add('hidden');showModal(`<div class="modal-kicker">⌂ THE GREEN REMEMBERS</div><h2>Hollow in the hillside</h2><p>Far from the iron road, the grass grows soft and tall. For a moment, you can just breathe.</p><button class="event-choice" data-rest="heal">Rest in the wild grass.<small>Recover 20 vitality.</small></button><button class="event-choice" data-rest="upgrade">Sharpen your thorns.<small>Gain 8 max vitality and recover 8 vitality.</small></button>`);overlay.querySelectorAll('.event-choice').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.rest==='heal')S.hp=Math.min(S.maxHp,S.hp+20);else{S.maxHp+=8;S.hp=Math.min(S.maxHp,S.hp+8);}overlay.classList.add('hidden');S.visited.push(S.node);if(S.floor>=8)return gameOver(true);S.floor++;const p=S.node.c;S.available=[0,1,2].filter(c=>Math.abs(c-p)<=1).map(c=>({f:S.floor,c}));renderMap();}));}
  function gameOver(won){S.phase='end';battleView.classList.add('hidden');mapView.classList.add('hidden');const title=won?'THE WILDING TAKES ROOT':'THE THICKET CLOSES';showModal(`<div class="end-screen"><div class="end-symbol">${won?'✿':'☠'}</div><div class="modal-kicker">${won?'THE OLD WORLD IS NO MORE':'A RUN ENDS, A SEED REMAINS'}</div><h2>${title}</h2><p>${won?'The iron crown cracks. Green shoots climb the ruins, and somewhere in the wild, a new song begins.':'The briars fold around you. But somewhere, beneath the iron, a small root keeps growing.'}<br><br>Floors reached: ${Math.min(S.floor+1,9)} · Cards gathered: ${S.deck.length-10} · Scrap carried: ${S.gold}</p><button id="again" class="modal-button">GROW WILD AGAIN ↗</button></div>`);$('#again').addEventListener('click',()=>{overlay.classList.add('hidden');gameScreen.classList.add('hidden');titleScreen.classList.remove('hidden');});}
  function fx(freq,duration){if(!S?.sound)return;try{const ctx=new(window.AudioContext||window.webkitAudioContext)(),o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=freq;g.gain.setValueAtTime(.035,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration);o.onended=()=>ctx.close();}catch(e){}}
  $('#start-run').addEventListener('click',startRun);$('#end-turn').addEventListener('click',endTurn);$('#map-button').addEventListener('click',()=>{if(S?.phase==='battle'){say('There is no turning back in the middle of a fight.');return;}if(S)renderMap();});
  $('#sound-toggle').addEventListener('click',()=>{if(!S)S={sound:true};S.sound=!S.sound;$('#sound-state').textContent=S.sound?'ON':'OFF';$('#sound-toggle').classList.toggle('sound-off',!S.sound);if(S.sound)fx(480,.08);});
})();
