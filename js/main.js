(()=>{
'use strict';
const canvas=document.getElementById('battlefield'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id),W=20,H=12;
let state,paused=false,speed=1,last=0,war=1,intermission=0;
const players=[];
const red='#e45151',blue='#4b9de8',rand=(a,b)=>Math.random()*(b-a)+a,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const terrain=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let n=Math.sin(x*1.7+y*.8)*Math.cos(y*1.3-x*.4);terrain.push({x,y,k:n>.62?'brush':n<-.67?'rock':'grass'})}
const points=[{x:6,y:3,owner:0,progress:0},{x:10,y:2,owner:0,progress:0},{x:13,y:5,owner:0,progress:0},{x:10,y:9,owner:0,progress:0},{x:6,y:8,owner:0,progress:0}];
function feed(tag,msg){let p=document.createElement('p'),b=document.createElement('b');b.textContent=tag;p.append(b,document.createTextNode(msg));$('intelFeed').prepend(p);while($('intelFeed').children.length>5)$('intelFeed').lastChild.remove()}
function spawn(team,player=null){const maxHp=player?250:100;state.units.push({team,x:team==='red'?2.1:17.9,y:rand(2,10),hp:maxHp,maxHp,speed:rand(.42,.62),cool:rand(0,1),alive:true,respawnAt:0,lastDamageAt:-99,damageWindowAt:0,damageWindow:0,shieldUntil:player?state.duration+4:0,veteran:player?false:Math.random()<.13,playerId:player?player.id:null,playerName:player?player.name:null});if(player)player.hp=maxHp}
function reset(){state={units:[],bullets:[],effects:[],redScore:state?state.redScore:0,blueScore:state?state.blueScore:0,redTerritory:0,blueTerritory:0,spawnR:0,spawnB:0,duration:0,ended:false};points.forEach(p=>{p.owner=0;p.progress=0});for(let i=0;i<5;i++){spawn('red');spawn('blue')}players.forEach(p=>spawn(p.team,p));$('countdown').classList.add('hidden');$('statusText').textContent='ENGAGEMENT';$('phaseText').textContent='CONQUÊTE DES ZONES';feed('SYSTÈME','Nouvelle guerre lancée. Les deux IA sont opérationnelles.')}
function renderRoster(){const redPlayers=players.filter(p=>p.team==='red'),bluePlayers=players.filter(p=>p.team==='blue');$('playerCount').textContent=players.length;$('redPlayerCount').textContent=redPlayers.length;$('bluePlayerCount').textContent=bluePlayers.length;$('redRoster').textContent=redPlayers.length?redPlayers.map(p=>'◆ '+p.name).join('  •  '):'Aucun joueur';$('blueRoster').textContent=bluePlayers.length?bluePlayers.map(p=>'◆ '+p.name).join('  •  '):'Aucun joueur';renderLeaderboard()} 
function renderLeaderboard(){for(const team of ['red','blue']){const box=$(team+'TopPlayers');if(!box)continue;const ranked=players.filter(p=>p.team===team).sort((a,b)=>b.kills-a.kills||b.damage-a.damage||a.deaths-b.deaths||a.name.localeCompare(b.name));box.replaceChildren();if(!ranked.length){const empty=document.createElement('div');empty.className='leader-empty';empty.textContent='En attente de combattants';box.append(empty);continue}ranked.slice(0,3).forEach((p,i)=>{const row=document.createElement('div');row.className='leader-row';const rank=document.createElement('b');rank.className='leader-rank';rank.textContent='#'+(i+1);const name=document.createElement('span');name.className='leader-name';name.textContent=p.name;const stats=document.createElement('small');stats.textContent=p.kills+' élim. · '+Math.round(p.damage)+' dégâts · '+p.deaths+' décès';row.append(rank,name,stats);box.append(row)})}}
function spectatorLeft(userId){const id=String(userId);const player=players.find(p=>p.id===id||p.tiktokUserId===id);if(!player)return false;const removedUnits=state.units.filter(u=>u.playerId===player.id);state.units=state.units.filter(u=>u.playerId!==player.id);state.bullets=state.bullets.filter(b=>!removedUnits.includes(b.target));players.splice(players.indexOf(player),1);renderRoster();feed('DÉPART LIVE',player.name+' a quitté le LIVE : soldat retiré immédiatement.');return true}
function joinPlayer(){const input=$('playerName'),name=input.value.trim().replace(/\s+/g,' ');if(!name){$('joinMessage').textContent='Entre un pseudo avant de rejoindre.';return}if(players.some(p=>p.name.toLowerCase()===name.toLowerCase())){$('joinMessage').textContent='Ce pseudo a déjà rejoint cette session.';return}const redCount=players.filter(p=>p.team==='red').length,blueCount=players.filter(p=>p.team==='blue').length,team=redCount<=blueCount?'red':'blue',player={id:'P'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name,team,kills:0,deaths:0,damage:0,hp:100};players.push(player);spawn(team,player);renderRoster();$('joinMessage').textContent=name+' rejoint la force '+(team==='red'?'ROUGE':'BLEUE')+'.';input.value='';feed('RECRUTEMENT',name+' affecté à la force '+(team==='red'?'rouge':'bleue')+'.')}
let focusCounts=new Map();
function targetFor(u,assign=false){let enemies=state.units.filter(v=>v.team!==u.team&&v.alive),best=null,dmin=4.2;for(let e of enemies){if(e.playerId&&(focusCounts.get(e)||0)>=3)continue;let d=Math.hypot(e.x-u.x,e.y-u.y);if(d<dmin){best=e;dmin=d}}if(best){if(assign)focusCounts.set(best,(focusCounts.get(best)||0)+1);return best}let wanted=points.filter(p=>p.owner!==(u.team==='red'?1:2)).sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y));return wanted[0]||{x:u.team==='red'?18:2,y:6}}
function end(winner){if(state.ended)return;state.ended=true;if(winner==='red')state.redScore++;else state.blueScore++;$('statusText').textContent=winner==='red'?'VICTOIRE ROUGE':'VICTOIRE BLEUE';$('phaseText').textContent='NOUVELLE GUERRE IMMINENTE';$('countdown').classList.remove('hidden');intermission=5;feed('RÉSULTAT','Victoire de la force '+(winner==='red'?'rouge':'bleue')+'. Le front est reconfiguré.')}
function update(dt){if(state.ended)return;state.duration+=dt;state.spawnR+=dt;state.spawnB+=dt;if(state.spawnR>3.5&&state.units.filter(u=>u.team==='red'&&u.alive).length<25){spawn('red');state.spawnR=0}if(state.spawnB>3.5&&state.units.filter(u=>u.team==='blue'&&u.alive).length<25){spawn('blue');state.spawnB=0}
focusCounts=new Map();for(let u of state.units){if(!u.alive)continue;u.cool-=dt;let t=targetFor(u,true);if(t.hp!==undefined&&Math.hypot(t.x-u.x,t.y-u.y)<3.8){if(u.cool<=0){state.bullets.push({x:u.x,y:u.y,tx:t.x,ty:t.y,target:t,shooter:u,life:.25});u.cool=u.playerId?rand(1.45,1.9):rand(.85,1.25)}continue}let dx=t.x-u.x,dy=t.y-u.y,d=Math.hypot(dx,dy)||1;const boost=u.boostUntil>state.duration?1.7:1;u.x=clamp(u.x+dx/d*u.speed*boost*dt,.5,19.5);u.y=clamp(u.y+dy/d*u.speed*boost*dt,.5,11.5)}
for(let b of state.bullets){b.life-=dt;if(b.life<=0&&!b.hit&&b.target.alive){b.hit=true;const victim=b.target.playerId?players.find(p=>p.id===b.target.playerId):null;let damage=b.target.playerId?8:17;if(b.target.playerId){if(state.duration<(b.target.shieldUntil||0))damage=0;else{if(state.duration-(b.target.damageWindowAt||0)>=1){b.target.damageWindowAt=state.duration;b.target.damageWindow=0}damage=Math.min(damage,Math.max(0,16-(b.target.damageWindow||0)));b.target.damageWindow=(b.target.damageWindow||0)+damage;b.target.lastDamageAt=state.duration}}b.target.hp=Math.max(0,b.target.hp-damage);const shooter=b.shooter&&b.shooter.playerId?players.find(p=>p.id===b.shooter.playerId):null;if(shooter){shooter.damage+=damage}if(victim)victim.hp=b.target.hp;if(b.target.hp<=0){b.target.alive=false;if(victim){victim.deaths++;victim.hp=0;b.target.respawnAt=state.duration+5;feed('JOUEUR',''+victim.name+' est neutralisé. Réapparition dans 5 secondes.')}if(shooter)shooter.kills++;state.effects.push({x:b.target.x,y:b.target.y,t:.45});if(Math.random()<.12)feed('COMBAT','Unité ennemie neutralisée.');renderLeaderboard()}}}state.bullets=state.bullets.filter(b=>b.life>0);
for(let p of points){let r=state.units.filter(u=>u.alive&&u.team==='red'&&Math.hypot(u.x-p.x,u.y-p.y)<1.1).length,b=state.units.filter(u=>u.alive&&u.team==='blue'&&Math.hypot(u.x-p.x,u.y-p.y)<1.1).length;if(r>b&&r){p.progress=clamp(p.progress+dt*.14,-1,1);if(p.progress>=1&&p.owner!==1){p.owner=1;p.progress=0;feed('ROUGE','Position stratégique capturée.')}}else if(b>r&&b){p.progress=clamp(p.progress-dt*.14,-1,1);if(p.progress<=-1&&p.owner!==2){p.owner=2;p.progress=0;feed('BLEU','Position stratégique capturée.')}}}
state.redTerritory=points.filter(p=>p.owner===1).length;state.blueTerritory=points.filter(p=>p.owner===2).length;for(const unit of state.units){if(unit.alive&&unit.playerId&&unit.hp<unit.maxHp&&state.duration-(unit.lastDamageAt||-99)>=5){unit.hp=Math.min(unit.maxHp,unit.hp+3.5*dt);const owner=players.find(p=>p.id===unit.playerId);if(owner)owner.hp=unit.hp}}for(const dead of state.units){if(!dead.alive&&dead.playerId&&dead.respawnAt&&state.duration>=dead.respawnAt){const owner=players.find(p=>p.id===dead.playerId);dead.respawnAt=0;if(owner){spawn(owner.team,owner);feed('RENFORT',owner.name+' revient au combat.')}}}state.units=state.units.filter(u=>u.alive||!u.playerId||u.respawnAt>state.duration);state.effects.forEach(e=>e.t-=dt);state.effects=state.effects.filter(e=>e.t>0);
let r=state.units.filter(u=>u.team==='red'&&u.alive).length,b=state.units.filter(u=>u.team==='blue'&&u.alive).length;
if(state.redTerritory===5||b===0||state.duration>240)end(state.redTerritory>state.blueTerritory||r>b?'red':'blue');if(state.blueTerritory===5||r===0)end(state.blueTerritory>state.redTerritory||b>r?'blue':'red')}
function base(x,y,team,cw,ch){let px=x*cw,py=y*ch;ctx.fillStyle=team==='red'?'#782f30':'#24577b';ctx.fillRect(px-cw*.7,py-ch*.8,cw*1.4,ch*1.6);ctx.strokeStyle=team==='red'?red:blue;ctx.lineWidth=2;ctx.strokeRect(px-cw*.7,py-ch*.8,cw*1.4,ch*1.6);ctx.fillStyle='#e5e9df';ctx.font='bold '+Math.max(8,cw*.24)+'px Arial';ctx.textAlign='center';ctx.fillText(team==='red'?'R':'B',px,py+3)}
function draw(){
let rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.floor(rect.width*dpr),h=Math.floor(rect.height*dpr);
if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
ctx.setTransform(dpr,0,0,dpr,0,0);
const cw=rect.width/W,ch=rect.height/H,m=Math.min(cw,ch);
ctx.clearRect(0,0,rect.width,rect.height);
// Natural battlefield ground: continuous terrain, not a tiled grid.
let ground=ctx.createLinearGradient(0,0,rect.width,rect.height);
ground.addColorStop(0,'#536347');ground.addColorStop(.48,'#394d38');ground.addColorStop(1,'#263d32');
ctx.fillStyle=ground;ctx.fillRect(0,0,rect.width,rect.height);
// Soft soil patches and vegetation clusters, placed deterministically.
for(let i=0;i<155;i++){
let x=((i*97+31)%997)/997*rect.width,y=((i*193+71)%991)/991*rect.height;
let r=m*(.12+((i*13)%17)/35);
ctx.fillStyle=i%3===0?'#172f24':i%3===1?'#78805a':'#243c2b';
ctx.globalAlpha=i%3===1?.12:.22;ctx.beginPath();ctx.ellipse(x,y,r*1.8,r,((i%7)-3)*.16,0,Math.PI*2);ctx.fill();
}
ctx.globalAlpha=1;
// Main dirt road with shoulders and wheel tracks.
ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cw*1.1,ch*6.4);ctx.bezierCurveTo(cw*4.4,ch*4.4,cw*7.1,ch*7.8,cw*10.2,ch*6.1);ctx.bezierCurveTo(cw*13.2,ch*4.4,cw*15.2,ch*7.4,cw*19,ch*5.5);
ctx.strokeStyle='#17251c';ctx.lineWidth=ch*.92;ctx.globalAlpha=.48;ctx.stroke();ctx.globalAlpha=1;
ctx.strokeStyle='#8a7950';ctx.lineWidth=ch*.63;ctx.stroke();
ctx.strokeStyle='#b3a06c';ctx.lineWidth=ch*.035;ctx.setLineDash([cw*.28,cw*.2]);ctx.stroke();ctx.setLineDash([]);
// Defensive trenches and sandbag positions.
function trench(x,y,angle){
ctx.save();ctx.translate(x*cw,y*ch);ctx.rotate(angle);
ctx.fillStyle='#17261d';ctx.beginPath();ctx.roundRect(-cw*.72,-ch*.19,cw*1.44,ch*.38,ch*.12);ctx.fill();
ctx.strokeStyle='#927e50';ctx.lineWidth=Math.max(1,m*.055);ctx.stroke();
for(let k=-2;k<=2;k++){ctx.fillStyle='#b4a078';ctx.beginPath();ctx.ellipse(k*cw*.24,-ch*.2,cw*.12,ch*.075,0,0,Math.PI*2);ctx.fill()}
ctx.restore();
}
trench(4.3,3.3,-.2);trench(7.8,8.9,.12);trench(14.9,3.2,.18);trench(15.6,9,-.2);
// Tree clusters with layered crowns and small cast shadows.
function tree(x,y,s){
let px=x*cw,py=y*ch,r=m*s;
ctx.fillStyle='#17251b88';ctx.beginPath();ctx.ellipse(px+r*.18,py+r*.42,r*.95,r*.48,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#203a29';ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#426044';ctx.beginPath();ctx.arc(px-r*.18,py-r*.18,r*.68,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#71805a';ctx.globalAlpha=.45;ctx.beginPath();ctx.arc(px-r*.22,py-r*.27,r*.28,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
ctx.strokeStyle='#14291e';ctx.lineWidth=1;ctx.stroke();
}
for(let i=0;i<34;i++){let x=1.5+((i*71)%173)/10,y=.5+((i*43+17)%108)/10;if((x<3.4||x>16.5)&&y>4.5&&y<7.5)continue;tree(x,y,.22+((i*7)%8)/22)}
// Rocks and low concrete cover.
for(let i=0;i<19;i++){let x=((i*137+53)%190)/10+.4,y=((i*59+23)%110)/10+.4;ctx.fillStyle='#26342e';ctx.beginPath();ctx.ellipse(x*cw,y*ch,m*.2,m*.12,(i%5)*.3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#89907a';ctx.globalAlpha=.35;ctx.beginPath();ctx.ellipse((x-.03)*cw,(y-.04)*ch,m*.12,m*.055,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
// Abandoned structures: concrete pads, roofs and shadows.
function building(x,y,team){
let px=x*cw,py=y*ch,bw=cw*1.05,bh=ch*.78;
ctx.fillStyle='#111c18aa';ctx.fillRect(px-bw*.5+3,py-bh*.5+4,bw,bh);
ctx.fillStyle='#777b68';ctx.fillRect(px-bw*.5,py-bh*.5,bw,bh);
ctx.fillStyle='#a2a18a';ctx.fillRect(px-bw*.39,py-bh*.5+2,bw*.78,bh*.65);
ctx.fillStyle='#414d43';ctx.fillRect(px-bw*.12,py-bh*.5+2,bw*.24,bh*.65);
ctx.strokeStyle=team==='red'?'#bd5950':'#5ca7d8';ctx.lineWidth=1.2;ctx.strokeRect(px-bw*.5,py-bh*.5,bw,bh);
}
building(4.9,6.2,'red');building(15.2,6.4,'blue');
// Spawn compounds with layered fortifications.
function base(x,y,team){
let px=x*cw,py=y*ch,col=team==='red'?'#f05b5c':'#56b7f7',dark=team==='red'?'#522d2c':'#203e50';
ctx.save();ctx.translate(px,py);
ctx.fillStyle='#0a120fa8';ctx.beginPath();ctx.ellipse(0,ch*.13,cw*.95,ch*.62,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle=dark;ctx.fillRect(-cw*.72,-ch*.56,cw*1.44,ch*1.12);
ctx.strokeStyle=col;ctx.lineWidth=2;ctx.strokeRect(-cw*.72,-ch*.56,cw*1.44,ch*1.12);
ctx.fillStyle='#a8a88d';ctx.fillRect(-cw*.47,-ch*.36,cw*.94,ch*.72);
ctx.fillStyle='#26352d';ctx.fillRect(-cw*.12,-ch*.35,cw*.24,ch*.7);
ctx.fillStyle=col;ctx.fillRect(-cw*.78,-ch*.7,cw*.18,ch*.22);
ctx.fillStyle='#f0eee0';ctx.font='900 '+Math.max(9,m*.36)+'px Arial';ctx.textAlign='center';ctx.fillText(team==='red'?'RED HQ':'BLUE HQ',0,ch*.9);
ctx.restore();
}
base(1.45,6,'red');base(18.55,6,'blue');
// Objective control points as physical radar beacons.
points.forEach((p,i)=>{
let x=(p.x+.5)*cw,y=(p.y+.5)*ch,col=p.owner===1?red:p.owner===2?blue:'#e1c987';
ctx.fillStyle='#0b1513a8';ctx.beginPath();ctx.ellipse(x,y+ch*.1,m*.52,m*.3,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#29372e';ctx.beginPath();ctx.arc(x,y,m*.36,0,Math.PI*2);ctx.fill();
ctx.strokeStyle=col;ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(x,y,m*.31,0,Math.PI*2);ctx.stroke();
ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,m*.12,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#f0dfad';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y-m*.5);ctx.lineTo(x,y-m*.9);ctx.stroke();
ctx.fillStyle='#f4eedc';ctx.font='bold '+Math.max(7,m*.2)+'px Arial';ctx.textAlign='center';ctx.fillText('OBJ '+(i+1),x,y+m*.66);
if(Math.abs(p.progress)>.01){ctx.strokeStyle=p.progress>0?red:blue;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,m*.49,-Math.PI/2,-Math.PI/2+p.progress*Math.PI*2);ctx.stroke()}
});
// Soldiers are now small top-down infantry silhouettes with helmets, packs and rifles.
for(let u of state.units){
if(!u.alive)continue;
let x=(u.x+.5)*cw,y=(u.y+.5)*ch;
let target=targetFor(u),angle=Math.atan2(target.y-u.y,target.x-u.x);
let teamColor=u.team==='red'?'#f05c61':'#61baff',uniform=u.team==='red'?'#633b3c':'#31566b';
ctx.save();ctx.translate(x,y);ctx.rotate(angle);
ctx.fillStyle='#07100dbb';ctx.beginPath();ctx.ellipse(0,m*.12,m*.34,m*.22,0,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#101b19';ctx.lineWidth=1;ctx.fillStyle=uniform;
ctx.beginPath();ctx.roundRect(-m*.16,-m*.25,m*.32,m*.53,m*.09);ctx.fill();ctx.stroke();
ctx.fillStyle='#b0a98b';ctx.fillRect(-m*.23,-m*.08,m*.12,m*.27);ctx.fillRect(m*.11,-m*.08,m*.12,m*.27);
ctx.fillStyle='#202c27';ctx.fillRect(-m*.12,m*.18,m*.1,m*.18);ctx.fillRect(m*.03,m*.18,m*.1,m*.18);
ctx.fillStyle=teamColor;ctx.beginPath();ctx.arc(0,-m*.29,m*.17,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e0d8bd';ctx.lineWidth=.8;ctx.stroke();
ctx.fillStyle='#d5cba9';ctx.beginPath();ctx.arc(0,-m*.3,m*.105,Math.PI,Math.PI*2);ctx.fill();
ctx.strokeStyle='#1a211e';ctx.lineWidth=Math.max(1,m*.07);ctx.beginPath();ctx.moveTo(m*.08,-m*.06);ctx.lineTo(m*.48,-m*.24);ctx.stroke();
ctx.strokeStyle=teamColor;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-m*.19,-m*.08);ctx.lineTo(-m*.19,m*.12);ctx.stroke();
ctx.restore();
// Team halo and player marker.
ctx.strokeStyle=teamColor;ctx.globalAlpha=.65;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,m*.42,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
if(u.playerName){
ctx.font='bold '+Math.max(8,m*.22)+'px Arial';ctx.textAlign='center';let label=u.playerName.length>13?u.playerName.slice(0,12)+'…':u.playerName;
ctx.lineWidth=3;ctx.strokeStyle='#07100f';ctx.strokeText(label,x,y-m*.62);ctx.fillStyle='#fff';ctx.fillText(label,x,y-m*.62);
let barW=m*.72,barY=y-m*.48;ctx.fillStyle='#101714';ctx.fillRect(x-barW/2,barY,barW,Math.max(3,m*.075));ctx.fillStyle=u.hp>60?'#62df91':u.hp>30?'#e9c45f':'#ff6262';ctx.fillRect(x-barW/2,barY,barW*clamp(u.hp/u.maxHp,0,1),Math.max(3,m*.075));
}
if(u.veteran){ctx.strokeStyle='#f5d78e';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,m*.53,0,Math.PI*2);ctx.stroke()}
}
// Projectiles, impacts and subtle muzzle/impact flashes.
for(let b of state.bullets){ctx.strokeStyle='#ffe2a5';ctx.lineWidth=1.8;ctx.shadowColor='#ffd17c';ctx.shadowBlur=7;ctx.beginPath();ctx.moveTo((b.x+.5)*cw,(b.y+.5)*ch);ctx.lineTo((b.tx+.5)*cw,(b.ty+.5)*ch);ctx.stroke();ctx.shadowBlur=0}
for(let e of state.effects){const ex=(e.x+.5)*cw,ey=(e.y+.5)*ch;if(e.type==='nuke'){const progress=1-e.t/2.8;ctx.save();ctx.globalAlpha=Math.min(.8,e.t);ctx.fillStyle='#f6d99a';ctx.beginPath();ctx.arc(ex,ey,m*e.radius*(.25+progress*.18),0,Math.PI*2);ctx.fill();ctx.fillStyle='#665b50';ctx.beginPath();ctx.arc(ex,ey-m*progress*1.8,m*(.45+progress*.65),0,Math.PI*2);ctx.fill();ctx.fillRect(ex-m*.18,ey-m*progress*1.4,m*.36,m*progress*1.4);ctx.restore()}else{ctx.strokeStyle=e.type==='supply'?'#78e0ad':'#ffd18a';ctx.globalAlpha=Math.min(1,e.t);ctx.lineWidth=e.type==='blast'?3:2;ctx.beginPath();ctx.arc(ex,ey,(1-e.t/(e.type==='supply'?1.4:1.4))*m*(e.radius||.95),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}}
// Tactical grid is intentionally subtle, only as a command overlay.
ctx.strokeStyle='#d9e2c51b';ctx.lineWidth=.6;for(let x=0;x<=W;x++){ctx.beginPath();ctx.moveTo(x*cw,0);ctx.lineTo(x*cw,rect.height);ctx.stroke()}for(let y=0;y<=H;y++){ctx.beginPath();ctx.moveTo(0,y*ch);ctx.lineTo(rect.width,y*ch);ctx.stroke()}
$('redUnits').textContent=state.units.filter(u=>u.team==='red'&&u.alive).length;
$('blueUnits').textContent=state.units.filter(u=>u.team==='blue'&&u.alive).length;
$('redTerritory').textContent=state.redTerritory;$('blueTerritory').textContent=state.blueTerritory;
$('redScore').textContent=state.redScore;$('blueScore').textContent=state.blueScore;
let total=state.redScore+state.blueScore||1;$('redScoreBar').style.width=(state.redScore/total*100)+'%';$('blueScoreBar').style.width=(state.blueScore/total*100)+'%';
let mm=Math.floor(state.duration/60),ss=Math.floor(state.duration%60);$('clock').textContent=String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0');$('warNumber').textContent='#'+String(war).padStart(3,'0');
}

let audioEnabled=false,audioContext=null,comboTrail=[];
function playSound(kind='click'){
 if(!audioEnabled)return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audioContext=audioContext||new AC();if(audioContext.state==='suspended')audioContext.resume();
  const now=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.connect(gain);gain.connect(audioContext.destination);
  const profiles={click:[520,.07,'sine'],grenade:[115,.32,'sawtooth'],drone:[190,.5,'triangle'],nuke:[58,1.05,'sawtooth'],supply:[660,.28,'sine'],combo:[880,.7,'triangle'],alert:[420,.18,'square']};
  const p=profiles[kind]||profiles.click;osc.type=p[2];osc.frequency.setValueAtTime(p[0],now);osc.frequency.exponentialRampToValueAtTime(Math.max(28,p[0]*.42),now+p[1]);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(kind==='nuke'?.22:.09,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+p[1]);
  osc.start(now);osc.stop(now+p[1]+.02);
 }catch(e){}
}
function impactFlash(kind){
 const wrap=document.querySelector('.canvas-wrap');if(wrap){wrap.classList.remove('impact');void wrap.offsetWidth;wrap.classList.add('impact')}
 const btn=document.querySelector('[data-gift="'+kind+'"]');if(btn){btn.classList.remove('triggered');void btn.offsetWidth;btn.classList.add('triggered')}
}
function addLiveComment(author,message,kind=''){
 const box=$('commentFeed');if(!box)return;
 const empty=box.querySelector('.comment-empty');if(empty)empty.remove();
 const row=document.createElement('div');row.className='live-comment '+kind;
 const who=document.createElement('b');who.textContent=author;
 const body=document.createElement('span');body.textContent=message;
 row.append(who,body);box.append(row);while(box.children.length>12)box.firstElementChild.remove();box.scrollTop=box.scrollHeight;
}
function commentCommand(raw){
 const value=raw.trim().toLowerCase().replace(/\s+/g,' ');
 if(!value)return;
 addLiveComment('SPECTATEUR',raw,'command');
 const commands={'!grenade':'grenade','!drone':'drone','!nuke':'nuke','!soin':'supply'};
 if(commands[value]){
  activateGift(commands[value]);comboTrail.push({cmd:value,time:Date.now()});comboTrail=comboTrail.filter(x=>Date.now()-x.time<15000).slice(-3);
  if(comboTrail.length===3&&comboTrail.map(x=>x.cmd).join('|')==='!grenade|!drone|!nuke'){
   const team=players.filter(p=>p.team==='red').length<=players.filter(p=>p.team==='blue').length?'red':'blue';
   const target=state.units.find(u=>u.alive&&u.team!==(team))||{x:team==='red'?14:6,y:6};
   state.effects.push({x:target.x,y:target.y,t:3.4,type:'nuke',radius:6.5});
   $('comboMessage').textContent='OPÉRATION TITAN ACTIVÉE — combo parfait ! La frappe ultime déferle sur le front.';
   $('comboMessage').classList.add('active');playSound('combo');impactFlash('nuke');
   addLiveComment('SYSTÈME','COMBO TITAN DÉBLOQUÉ : GRENADE + DRONE + NUCLÉAIRE !','combo');
   feed('OPÉRATION TITAN','Combo de commentaires réussi : frappe ultime déclenchée.');
   activateGift('nuke');comboTrail=[];
  }
  return;
 }
 if(value==='!attaque'){
  const redCount=players.filter(p=>p.team==='red').length,blueCount=players.filter(p=>p.team==='blue').length,team=redCount<=blueCount?'red':'blue';
  state.units.filter(u=>u.alive&&u.team===team).forEach(u=>u.boostUntil=state.duration+8);
  state.effects.push({x:team==='red'?3:17,y:6,t:1.8,type:'supply',radius:4});
  $('comboMessage').textContent='ORDRE D’ASSAUT — vitesse alliée augmentée pendant 8 secondes.';
  playSound('alert');feed('COMMENTAIRE','Ordre d’assaut transmis à la force '+team+'.');return;
 }
 addLiveComment('SYSTÈME','Commande inconnue. Essaie !grenade, !drone, !nuke, !soin ou !attaque.');
}

function activateGift(type){
 const redCount=players.filter(p=>p.team==='red').length,blueCount=players.filter(p=>p.team==='blue').length;
 const team=redCount<=blueCount?'red':'blue',enemy=team==='red'?'blue':'red',teamUnits=state.units.filter(u=>u.alive&&u.team===team),enemyUnits=state.units.filter(u=>u.alive&&u.team===enemy);
 if(!teamUnits.length){$('giftMessage').textContent='Aucun soldat allié à soutenir.';return}
 const center=enemyUnits.sort((a,b)=>Math.hypot(a.x-(team==='red'?14:6),a.y-6)-Math.hypot(b.x-(team==='red'?14:6),b.y-6))[0]||{x:team==='red'?14:6,y:6};
 if(type==='grenade'||type==='drone'||type==='nuke'){
  const radius=type==='grenade'?1.8:type==='drone'?3.1:5.2;
  const damage=type==='grenade'?38:type==='drone'?48:62;
  let hits=0;
  for(const u of enemyUnits){const d=Math.hypot(u.x-center.x,u.y-center.y);if(d<=radius){let amount=damage*(1-d/(radius*1.5));if(u.playerId)amount=Math.min(amount, type==='nuke'?20:12);u.hp=Math.max(0,u.hp-amount);const owner=u.playerId?players.find(p=>p.id===u.playerId):null;if(owner)owner.hp=u.hp;if(u.hp<=0){u.alive=false;if(owner){owner.hp=0;owner.deaths++;u.respawnAt=state.duration+5}hits++}}}
  state.effects.push({x:center.x,y:center.y,t:type==='nuke'?2.8:1.4,type:type,radius});
  if(type==='drone'){for(let i=0;i<3;i++)state.effects.push({x:clamp(center.x+rand(-1.5,1.5),.5,19.5),y:clamp(center.y+rand(-1.3,1.3),.5,11.5),t:1.1,type:'blast',radius:1.2})}
  const label=type==='grenade'?'Grenade':type==='drone'?'Frappe du drone':'DRONE NUCLÉAIRE';
  playSound(type);impactFlash(type);
  $('giftMessage').textContent=label+' déclenché pour la force '+(team==='red'?'ROUGE':'BLEUE')+' · '+hits+' neutralisation(s).';
  feed('CADEAU',label+' offert à la force '+team+'.');
 }else if(type==='supply'){
  let healed=0;
  for(const u of teamUnits){if(u.playerId){const old=u.hp;u.hp=Math.min(u.maxHp,u.hp+65);const owner=players.find(p=>p.id===u.playerId);if(owner)owner.hp=u.hp;if(u.hp>old)healed++}u.shieldUntil=Math.max(u.shieldUntil||0,state.duration+5)}
  state.effects.push({x:team==='red'?3:17,y:6,t:1.4,type:'supply',radius:4});
  playSound('supply');impactFlash('supply');
  $('giftMessage').textContent='Ravitaillement livré : soins et bouclier temporaire pour la force '+(team==='red'?'ROUGE':'BLEUE')+'.';
  feed('CADEAU','Ravitaillement et boucliers distribués à la force '+team+'.');
 }
 renderLeaderboard();
}


/* === THREE-DIMENSIONAL BATTLEFIELD === */
let three=null,threeActive=false,threeUnits=new Map(),threeEffects=new Map(),orbit={yaw:0.18,pitch:0.72,distance:17,drag:false,lastX:0,lastY:0};
function init3D(){
 const stage=$('threeStage');if(!stage||!window.THREE)return false;
 const T=window.THREE,scene=new T.Scene();scene.background=new T.Color(0x18251f);scene.fog=new T.Fog(0x18251f,19,42);
 const camera=new T.PerspectiveCamera(48,1,.1,100);const renderer=new T.WebGLRenderer({antialias:false,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(stage.clientWidth||640,stage.clientHeight||340);renderer.outputEncoding=T.sRGBEncoding;
 stage.appendChild(renderer.domElement);
 scene.add(new T.HemisphereLight(0xddebdc,0x293326,1.45));
 const sun=new T.DirectionalLight(0xffe4b6,1.6);sun.position.set(-7,14,8);scene.add(sun);
 const mat=(color,roughness=1)=>new T.MeshStandardMaterial({color,roughness});
 const ground=new T.Mesh(new T.PlaneGeometry(20,12),mat(0x536448));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);
 const patchMat=[mat(0x3d5638),mat(0x65734c),mat(0x293f30)];
 for(let i=0;i<85;i++){const x=((i*97+31)%997)/997*19-9.5,z=((i*193+71)%991)/991*11-5.5;const p=new T.Mesh(new T.CircleGeometry(.12+(i%5)*.07,7),patchMat[i%3]);p.rotation.x=-Math.PI/2;p.position.set(x,-.105,z);scene.add(p)}
 const road=new T.Mesh(new T.PlaneGeometry(20,1.35),mat(0x887650));road.rotation.x=-Math.PI/2;road.position.set(0,-.08,0);road.rotation.z=.04;scene.add(road);
 const line=new T.Mesh(new T.PlaneGeometry(20,.035),mat(0xc2a875));line.rotation.x=-Math.PI/2;line.position.set(0,-.065,0);line.rotation.z=.04;scene.add(line);
 // Low-poly hills, trees, rocks and defensive structures.
 for(let i=0;i<9;i++){const hill=new T.Mesh(new T.ConeGeometry(.8+(i%3)*.35,.45+(i%4)*.12,7),mat(i%2?0x40583b:0x344b35));hill.position.set(-8+(i*37%160)/10,-.02,-5+(i*23%100)/10);scene.add(hill)}
 for(let i=0;i<38;i++){const x=-9+(i*71%180)/10,z=-5.3+(i*43%105)/10;const trunk=new T.Mesh(new T.CylinderGeometry(.045,.07,.38,5),mat(0x59452f));trunk.position.set(x,.12,z);scene.add(trunk);const crown=new T.Mesh(new T.ConeGeometry(.28+(i%3)*.06,.75+(i%4)*.1,6),mat(i%2?0x31583a:0x456b42));crown.position.set(x,.62,z);scene.add(crown)}
 for(let i=0;i<16;i++){const rock=new T.Mesh(new T.DodecahedronGeometry(.17+(i%3)*.06,0),mat(0x737b68));rock.position.set(-9+(i*47%180)/10,.08,-5+(i*29%100)/10);rock.scale.y=.55;scene.add(rock)}
 function building(x,z,color){const b=new T.Mesh(new T.BoxGeometry(1.1,.65,.8),mat(0x858b78));b.position.set(x,.22,z);scene.add(b);const roof=new T.Mesh(new T.BoxGeometry(1.18,.12,.88),mat(color));roof.position.set(x,.59,z);scene.add(roof)}
 building(-5.1,.2,0x9e5550);building(5.1,.35,0x4e8dbb);
 function base(x,z,color){const pad=new T.Mesh(new T.BoxGeometry(1.7,.18,1.45),mat(0x303e39));pad.position.set(x,-.01,z);scene.add(pad);const flag=new T.Mesh(new T.BoxGeometry(.07,1,.07),mat(0xd8d2b9));flag.position.set(x,.55,z);scene.add(flag);const banner=new T.Mesh(new T.BoxGeometry(.48,.25,.04),mat(color));banner.position.set(x+.23,.83,z);scene.add(banner)}
 base(-8.35,0,0xe45151);base(8.35,0,0x4b9de8);
 const objectiveMeshes=[];
 points.forEach((p,i)=>{const g=new T.Group();const ring=new T.Mesh(new T.TorusGeometry(.34,.045,6,18),mat(0xd9c27e));ring.rotation.x=Math.PI/2;g.add(ring);const pole=new T.Mesh(new T.CylinderGeometry(.025,.025,.65,5),mat(0xc8c4a8));pole.position.y=.32;g.add(pole);const beacon=new T.Mesh(new T.SphereGeometry(.12,8,6),mat(0xe4c878));beacon.position.y=.7;g.add(beacon);g.position.set(p.x-10,0,p.y-6);scene.add(g);objectiveMeshes.push({group:g,ring,beacon})});
 const unitGeo=new T.CylinderGeometry(.13,.13,.38,7),helmetGeo=new T.SphereGeometry(.12,8,6),rifleGeo=new T.BoxGeometry(.38,.045,.055);
 function makeUnit(u){const g=new T.Group(),isRed=u.team==='red',color=isRed?0xc34b50:0x438fc4,uniform=isRed?0x583a3a:0x31536a;const body=new T.Mesh(unitGeo,mat(uniform));body.position.y=.25;g.add(body);const helmet=new T.Mesh(helmetGeo,mat(color));helmet.position.y=.49;g.add(helmet);const rifle=new T.Mesh(rifleGeo,mat(0x202823));rifle.position.set(.2,.31,0);g.add(rifle);const ring=new T.Mesh(new T.TorusGeometry(.25,.025,5,14),mat(color));ring.rotation.x=Math.PI/2;ring.position.y=.035;g.add(ring);const hp=new T.Mesh(new T.BoxGeometry(.42,.035,.035),mat(0x68df91));hp.position.y=.68;g.add(hp);g.userData={hp};scene.add(g);return g}
 three={scene,camera,renderer,stage,objectiveMeshes,resize(){const w=stage.clientWidth||640,h=stage.clientHeight||340;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)},render(){
  const target=new T.Vector3(0,0,0),d=orbit.distance;camera.position.set(Math.sin(orbit.yaw)*Math.cos(orbit.pitch)*d,Math.sin(orbit.pitch)*d,Math.cos(orbit.yaw)*Math.cos(orbit.pitch)*d);camera.lookAt(target);
  const seen=new Set();
  for(const u of state.units){if(!u.alive)continue;let mesh=threeUnits.get(u);if(!mesh){mesh=makeUnit(u);threeUnits.set(u,mesh)}seen.add(u);mesh.position.set(u.x-10,0,u.y-6);const targetUnit=targetFor(u);mesh.rotation.y=Math.atan2(targetUnit.x-u.x,targetUnit.y-u.y);mesh.userData.hp.scale.x=Math.max(.02,u.hp/u.maxHp);mesh.userData.hp.material.color.set(u.hp>60?0x68df91:u.hp>30?0xe9c45f:0xff6262)}
  for(const [u,m] of threeUnits){if(!seen.has(u)){scene.remove(m);m.traverse(o=>{if(o.geometry)o.geometry.dispose()});threeUnits.delete(u)}}
  points.forEach((p,i)=>{const o=objectiveMeshes[i];o.group.position.set(p.x-10,0,p.y-6);o.ring.material.color.set(p.owner===1?0xe45151:p.owner===2?0x4b9de8:0xd9c27e);o.beacon.material.color.copy(o.ring.material.color)});
  renderer.render(scene,camera);
 }};
 const activePointers=new Map();let pinchStart=0;
 stage.addEventListener('pointerdown',e=>{activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);if(activePointers.size===1){orbit.drag=true;orbit.lastX=e.clientX;orbit.lastY=e.clientY}else if(activePointers.size===2){const pts=[...activePointers.values()];pinchStart=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);orbit.drag=false}});
 stage.addEventListener('pointermove',e=>{if(!activePointers.has(e.pointerId))return;activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(activePointers.size>=2){const pts=[...activePointers.values()],d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);if(pinchStart)orbit.distance=clamp(orbit.distance+(pinchStart-d)*.025,9,27);pinchStart=d;return}if(!orbit.drag)return;orbit.yaw-=(e.clientX-orbit.lastX)*.008;orbit.pitch=clamp(orbit.pitch+(e.clientY-orbit.lastY)*.006,.28,1.35);orbit.lastX=e.clientX;orbit.lastY=e.clientY});
 const stopPointer=e=>{activePointers.delete(e.pointerId);if(activePointers.size<2)pinchStart=0;orbit.drag=activePointers.size===1;if(orbit.drag){const p=[...activePointers.values()][0];orbit.lastX=p.x;orbit.lastY=p.y}};
 stage.addEventListener('pointerup',stopPointer);stage.addEventListener('pointercancel',stopPointer);
 stage.addEventListener('wheel',e=>{orbit.distance=clamp(orbit.distance+e.deltaY*.012,9,27);e.preventDefault()},{passive:false});
 window.addEventListener('resize',()=>three&&three.resize());
 const hint=document.createElement('div');hint.className='three-hint';hint.textContent='GLISSER POUR TOURNER · PINCER / ZOOMER';stage.appendChild(hint);
 return true;
}
function toggle3D(){if(!three&&!init3D()){feed('3D','WebGL indisponible sur ce navigateur. La vue tactique 2D reste active.');return}threeActive=!threeActive;$('threeStage').classList.toggle('active',threeActive);$('battlefield').style.visibility=threeActive?'hidden':'visible';$('view3dBtn').textContent=threeActive?'VUE 2D':'VUE 3D';if(threeActive)three.resize();feed('CAMÉRA',threeActive?'Vue 3D immersive activée. Glisse pour tourner autour du front.':'Retour à la carte tactique 2D.')}

function loop(now){let dt=Math.min((now-last)/1000||0,.05)*speed;last=now;if(!paused){if(state.ended){intermission-=dt;$('countdownNumber').textContent=Math.max(0,Math.ceil(intermission));if(intermission<=0){war++;reset()}}else update(dt)}draw();if(threeActive&&three)three.render();requestAnimationFrame(loop)}
$('view3dBtn').onclick=toggle3D;$('pauseBtn').onclick=()=>{paused=!paused;$('pauseBtn').textContent=paused?'▶ REPRENDRE':'Ⅱ PAUSE'};$('speedBtn').onclick=()=>{speed=speed===1?2:speed===2?3:1;$('speedBtn').textContent='» VITESSE ×'+speed};$('restartBtn').onclick=()=>{war++;reset()};window.teamBattleSpectatorLeft=spectatorLeft;$('joinBtn').onclick=joinPlayer;document.querySelectorAll('[data-gift]').forEach(btn=>btn.addEventListener('click',()=>activateGift(btn.dataset.gift)));$('playerName').addEventListener('keydown',e=>{if(e.key==='Enter')joinPlayer()});$('soundBtn').onclick=()=>{audioEnabled=!audioEnabled;$('soundBtn').textContent=audioEnabled?'♫ ON':'♫';$('soundBtn').classList.toggle('sound-active',audioEnabled);if(audioEnabled){playSound('alert');feed('AUDIO','Ambiance sonore activée.')}else feed('AUDIO','Ambiance sonore coupée.')};
$('commentForm').addEventListener('submit',e=>{e.preventDefault();const input=$('commentInput'),value=input.value.trim();if(!value)return;commentCommand(value);input.value='';});window.addEventListener('resize',draw);reset();renderRoster();renderLeaderboard();requestAnimationFrame(loop);
})();