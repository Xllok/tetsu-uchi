'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const F=Forge, A=Art, canvas=$('scene'), ctx=canvas.getContext('2d'), field=$('field');
  const storeKey='tetsu-uchi.v1';
  let prefs={sound:true,bests:{}};
  try{
    const value=JSON.parse(localStorage.getItem(storeKey));
    if(value && typeof value.bests==='object' && value.bests) prefs=value;
  }catch{}
  function save(){try{localStorage.setItem(storeKey,JSON.stringify(prefs))}catch{}}
  const tokyoDate=()=>new Date(Date.now()+9*3600*1000).toISOString().slice(0,10);
  const query=new URLSearchParams(location.search);
  const stamp=query.get('day');
  const opponent=Number(query.get('beat'));
  const hasOpponent=Number.isInteger(opponent)&&opponent>0&&opponent<=10500;
  let day=stamp && /^20\d\d-\d\d-\d\d$/.test(stamp) && Number.isFinite(Date.parse(stamp)) && new Date(stamp).toISOString().slice(0,10)===stamp?stamp:tokyoDate();
  let tasks=[...F.templates,F.daily(day)];
  let taskIndex=Math.max(0,tasks.findIndex(t=>t.id===query.get('target')||(t.id.startsWith('daily-')&&query.get('target')==='daily')));
  const sharedIndex=taskIndex;
  const pops=[];
  let task,shape,percent,used,aim=.5,hold=null,motion=null,scoreResult=null,dialogMode='',audioCtx;
  let W,H,tall,width,height,midY,footY,hammerSize,displayWidth;
  let lastFrame=performance.now(),refresh=true,tipTimer,frameID,active=true,shake=0;
  const modal=$('modal'),panel=$('content');
  const lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const isTouch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>1;
  const hammer=A.hammer(),steel=document.createElement('canvas');
  steel.width=220;steel.height=44;
  const particles=[];
  A.decorate(document);
  if(isTouch)$('actionText').textContent='タップ';
  for(let i=0;i<F.LIMIT;i++){
    const cell=document.createElement('span');
    cell.style.setProperty('--bar','hsl('+(11+i*1.87)+' 100% 57%)');$('meter').append(cell);
  }
  function syncSound(){
    $('sound').setAttribute('aria-pressed',String(!!prefs.sound));
    $('sound').title=prefs.sound?'音を消す':'音を出す';
    $('sound').setAttribute('aria-label',$('sound').title);
    $('sound').firstElementChild.innerHTML=A.icon(prefs.sound?'volume':'muted');
  }
  function startAudio(){
    if(!prefs.sound)return;
    try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})}catch{}
  }
  // Inharmonic steel resonances, a short low thud and an impact transient.
  function impact(x,strength,quenched=false) {
    if(!prefs.sound||!audioCtx)return;
    const a=audioCtx,t=a.currentTime, volume=.8+.28*strength;
    const pitch=quenched?.7:.96+.13*x+.055*Math.random();
    for(const [f,g,d] of [[135,.19,.10],[357,.083,.16],[904,.082,.5],[1497,.052,.32],[2369,.026,.39],[3788,.013,.13]]) {
      const osc=a.createOscillator(),gain=a.createGain();
      osc.frequency.value=f*pitch;
      if(f<200)osc.frequency.exponentialRampToValueAtTime(56,t+.085);
      gain.gain.setValueAtTime(.00001,t);
      gain.gain.exponentialRampToValueAtTime(g*volume,t+.002);
      gain.gain.exponentialRampToValueAtTime(.00001,t+d);
      osc.connect(gain);gain.connect(a.destination);osc.start(t);osc.stop(t+d+.01);
    }
    const duration=quenched?.65:.06,buffer=a.createBuffer(1,Math.round(a.sampleRate*duration),a.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,quenched?2:4);
    const noise=a.createBufferSource(),filter=a.createBiquadFilter(),level=a.createGain();
    noise.buffer=buffer;filter.type='bandpass';filter.frequency.value=quenched?4200:1780;
    level.gain.value=quenched?.12:.3;noise.connect(filter);filter.connect(level);level.connect(a.destination);noise.start();
  }
  function layout(){
    W=canvas.clientWidth;H=canvas.clientHeight;tall=W<=H;
    canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false;
    width=tall?Math.min(W*.89,H*.77):Math.min(W*(W/H<1.4?.7:.565),H*1.07);
    height=tall?Math.min(width*.235,H*.115):Math.min(width*.188,H*.155);
    footY=Math.round(H*(tall?.58:.677));
    midY=Math.round(footY-height/2);
    hammerSize=Math.min(H*(tall?.128:.162),width*(tall?.31:.223));
    displayWidth=width*F.lengthOf(shape,task);
    refresh=true;
  }
  function tip(text,ms=1700){
    clearTimeout(tipTimer);$('tip').textContent=text;$('tip').classList.add('show');
    tipTimer=setTimeout(()=>$('tip').classList.remove('show'),ms);
  }
  function digits(id,val){
    const elem=$(id);elem.innerHTML=A.figures(val);
    elem.setAttribute('aria-label',String(val));
  }
  function stats(){
    $('best').textContent=prefs.bests[task.id]?.points?.toLocaleString('en-US')??'---';
    digits('hits',F.LIMIT-used);
    digits('percent',percent.toFixed(1));
    $('percent').classList.toggle('pop',false);
    if(used) { void $('percent').offsetWidth; $('percent').classList.add('pop') }
    [...$('meter').children].forEach((e,i)=>e.classList.toggle('spent',i>=F.LIMIT-used));
    $('status').textContent=task.name+' 残り'+(F.LIMIT-used)+'打、再現度'+percent.toFixed(1)+'%';
  }
  function newRound(index=taskIndex,updateLink=true){
    dismiss();hold=null;motion=null;particles.length=0;shake=0;aim=.5;scoreResult=null;pops.length=0;
    taskIndex=(index+tasks.length)%tasks.length;task=tasks[taskIndex];
    shape=F.blank();percent=used=0;
    $('targetTag').textContent=hasOpponent && taskIndex===sharedIndex?'挑戦状 '+opponent.toLocaleString('en-US')+' pt':isDaily()?(day===tokyoDate()?'今日のお題':day.slice(5).replace('-','/')+' のお題'):'お題';
    $('weaponName').textContent=task.name;
    $('tip').classList.remove('show');
    $('finish').lastChild.textContent='仕上げる';
    A.blade($('targetArt'),task);
    if(updateLink&&/^https?:$/.test(location.protocol)){
      const url=new URL(location.href);
      url.search='';url.hash='';
      if(taskIndex>0)url.searchParams.set('target',isDaily()?'daily':task.id);
      if(isDaily() && day!==tokyoDate())url.searchParams.set('day',day);
      if(hasOpponent && taskIndex===sharedIndex)url.searchParams.set('beat',opponent);
      try{history.replaceState(null,'',url)}catch{}
    }
    layout();stats();
  }
  const isDaily=()=>task.id.startsWith('daily-');
  function glow(x,y,rx,ry,color,alpha=1){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const grad=ctx.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'rgba('+color+','+alpha+')');
    grad.addColorStop(.54,'rgba('+color+','+alpha*.38+')');grad.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function strokeGoal(c,x,y,w,h,small=false) {
    const goal=task.goal,n=goal.length;
    c.save();c.beginPath();
    for(let i=0;i<n;i++)c.lineTo(x+(i/(n-1)-.5)*w,y-goal[i]*h/2);
    for(let i=n-1;i>=0;i--)c.lineTo(x+(i/(n-1)-.5)*w,y+goal[i]*h/2);
    c.closePath();
    c.fillStyle='rgba(95,35,12,.065)';c.fill();
    const s=small?1:Math.min(1.7,Math.max(.8,w/640));
    c.setLineDash([8*s,5*s]);c.lineJoin='round';
    c.lineWidth=4.8*s;c.strokeStyle='rgba(72,26,15,.75)';c.stroke();
    c.lineWidth=2.65*s;c.strokeStyle='#fffeed';c.stroke();
    c.restore();
  }
  function burst(at,v) {
    if(lowMotion.matches)return;
    const y=midY-F.thickness(shape,at)*height*.46;
    const x=W/2+(at-.5)*displayWidth;
    for(let i=0;i<37+v*22;i++){
      const sign=Math.random()>.5?1:-1,a=Math.random()*1.42,speed=(.35+Math.random()*.73)*height*(2.6+v);
      const ttl=.13+Math.random()*.44;
      particles.push({x,y,dx:Math.cos(a)*speed*sign,dy:-Math.sin(a)*speed,life:ttl,ttl,size:1+Math.random()*height*.028});
    }
    shake=1+v*1.25;
  }
  function fireFX(time,dt){
    if(lowMotion.matches)return;
    const fx=tall?.08:.055;
    ctx.save();ctx.globalCompositeOperation='lighter';
    glow(W*fx,H*(tall?.447:.5),W*(tall?.16:.105),H*.21,'253,65,4',.1+.075*Math.sin(time*4)+.04*Math.cos(time*16));
    for(let i=0;i<54;i++){
      const t=(time*(.07+.25*((i*31%23)/23))+(i*1.31))%1;
      const d=i<32;
      const x=d?W*(fx+Math.sin(i*8831)*.063+t*(.13+Math.sin(i*22)*.1)):W*(.5+.45*Math.sin(23*i)+.04*Math.sin(i*855)*t);
      const y=d?H*((tall?.49:.57)-.49*t):H*(.75-.53*t);
      const s=1+i%3;
      ctx.globalAlpha=Math.max(0,Math.sin(t*Math.PI))*(d?.9:.48);
      ctx.fillStyle=['#ff9b32','#f14818','#e75310'][i%3];ctx.fillRect(Math.round(x),Math.round(y),s,s+2);
    }
    ctx.restore();
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.life-=dt;
      if(p.life<0){particles.splice(i,1);continue}
      p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=height*7*dt;
      if(p.y>=footY&&p.dy>0){p.y=footY;p.dy*=-.32;p.dx*=.71}
      ctx.strokeStyle=p.life/p.ttl>.7?'#fffacd':p.life/p.ttl>.4?'#ffbb36':'#ff5c1e';
      ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(p.x,p.y);
      ctx.lineTo(p.x-p.dx*.021,p.y-p.dy*.021);ctx.stroke();
    }
  }
  function drawHammer(at,surfaceY,now,progress,charge){
    const u=hammerSize/48;
    const bob=lowMotion.matches?0:Math.sin(now*.0029)*height*.019;
    const bottom=surfaceY-((tall?.38:.32)*height+charge*height*.21+bob)*(1-progress);
    const angle=(-.32+charge*.27)*(1-progress);
    const left=at>W*.76 && tall;
    const scale=left?-1:1;
    ctx.save();ctx.translate(Math.round(at),Math.round(bottom));ctx.scale(scale,1);ctx.rotate(angle);
    ctx.drawImage(hammer,Math.round(-15*u),Math.round(-46*u),Math.round(100*u),Math.round(48*u));
    ctx.restore();
    if(progress<.2){
      const s=Math.max(2,Math.round(hammerSize*.025));
      const y=Math.round(surfaceY-4.8*s+(lowMotion.matches?0:1.6*Math.sin(now*.005)));
      for(let i=0;i<3;i++){
        ctx.fillStyle='#462313';ctx.fillRect(Math.round(at)-s*(3-i)-1,y+s*i+1,s*(6-i*2)+2,s+1);
        ctx.fillStyle='#ffdb76';ctx.fillRect(Math.round(at)-s*(3-i),y+s*i,s*(6-i*2),s);
      }
      if(charge>0) {
        const length=hammerSize*.82;
        const x=F.clamp(at-length/2,4,W-length-4);
        ctx.fillStyle='#10101c';ctx.fillRect(x,bottom+4,length,8);
        ctx.fillStyle=charge>=1?'#fff5ab':'#ffa026';ctx.fillRect(x+2,bottom+6,(length-4)*charge,4);
      }
    }
  }
  function forceAt(now){return hold?F.clamp((now-hold.start-175)/570):0}
  function drawPopups(now){
    for(let i=pops.length-1;i>=0;i--){
      const p=pops[i], life=(now-p.start)/770;
      if(life>1){pops.splice(i,1);continue}
      const positive=p.delta>0;
      const size=Math.round(F.clamp(hammerSize*.205,15,32));
      const dx=p.x>.23?-1:1;
      const x=F.clamp(W/2+displayWidth*(p.x-.5)+dx*hammerSize*.77,size*2,W-size*2);
      const y=midY-height*.68-life*hammerSize*.53;
      ctx.save();
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='900 '+size+'px "Courier New",monospace';
      ctx.globalAlpha=F.clamp((1-life)*3);ctx.lineJoin='round';ctx.lineWidth=4;
      ctx.strokeStyle='#1a111e';ctx.fillStyle=positive?'#ffe591':'#ff8775';
      const label=(positive?'+':'')+p.delta.toFixed(1)+'%';
      ctx.strokeText(label,x,y);ctx.fillText(label,x,y);
      ctx.restore();
    }
  }
  function landStrike(now){
    if(!motion||motion.fired)return;
    motion.fired=true;
    impact(motion.x,motion.power);
    burst(motion.x,motion.power);
    pops.length=0;
    if(!lowMotion.matches)pops.push({x:motion.x,delta:motion.delta,start:now});
    stats();
  }
  function draw(now){
    const dt=Math.min(.05,(now-lastFrame)/1000);lastFrame=now;
    const seconds=now/1000;
    let currentShape=shape,progress=0,flash=0,hitX=aim;
    if(motion){
      const age=now-motion.start;hitX=motion.x;
      if(age<motion.land){
        currentShape=motion.before;progress=(age/motion.land)**2;
      } else {
        landStrike(now);
        const release=age-motion.land;
        progress=Math.max(0,1-release/169)**3;
        flash=Math.max(0,1-release/233);
        if(release<101)currentShape=shape.map((s,i)=>s+(motion.before[i]-s)*Math.pow(1-release/101,3));
        if(release>245){motion=null;refresh=true}
      }
    }
    displayWidth=Math.round(F.lengthOf(currentShape,task)*width);
    const bx=Math.round((W-displayWidth)/2),by=Math.round(midY-height/2);
    ctx.clearRect(0,0,W,H);ctx.save();
    if(shake>.08){ctx.translate(Math.round(Math.sin(now*.118)*shake),Math.round(Math.cos(now*.094)*shake*1.9));shake*=Math.pow(.72,dt*60)}
    const pulse=lowMotion.matches?0:Math.sin(seconds*4)*.04;
    glow(W/2,footY+2,displayWidth*.73,height*.39,'255,70,7',.65+pulse);
    glow(W/2,footY+height*.025,displayWidth*.57,height*.115,'255,145,5',.72);
    glow(W/2,midY,displayWidth*.75,height*1.1,'249,43,4',.37+pulse);
    ctx.save();
    ctx.shadowBlur=height*.25;ctx.shadowColor='#ff4508';
    if(refresh||motion){A.heatSteel(steel,currentShape,used,hitX,flash);refresh=false}
    ctx.drawImage(steel,bx,by,displayWidth,Math.round(height));ctx.restore();
    const impactX=W/2+(hitX-.5)*displayWidth;
    const surfaceY=midY-F.thickness(currentShape,hitX)*height*.5;
    if(flash>.01)glow(impactX,surfaceY,hammerSize*.88,hammerSize*.69,'255,200,53',flash*.83);
    strokeGoal(ctx,W/2,midY,width,height);
    if(!scoreResult)drawHammer(impactX,surfaceY,now,progress,forceAt(now));
    fireFX(seconds,dt);drawPopups(now);ctx.restore();
    if(used>=F.LIMIT&&!motion&&!scoreResult&&!modal.open) finish();
    if(active)frameID=requestAnimationFrame(draw);
  }
  function pointerAim(clientX) {
    return F.clamp((clientX-canvas.getBoundingClientRect().left-W/2)/displayWidth+.5);
  }
  function canStrike(){
    return !modal.open&&!scoreResult&&used<F.LIMIT;
  }
  function begin(id){
    if(hold || !canStrike())return;
    startAudio();
    // An immediately repeated hit should never be eaten by the previous swing.
    if(motion){landStrike(performance.now());motion=null;refresh=true;displayWidth=width*F.lengthOf(shape,task)}
    hold={id,start:performance.now()};
  }
  function release(id){
    if(!hold||hold.id!==id)return;
    const now=performance.now(),power=forceAt(now);hold=null;
    if(!canStrike())return;
    const before=shape.slice(),previous=percent;
    F.strike(shape,aim,power);
    used++;percent=F.similarity(shape,task);
    motion={start:now,x:aim,power,before,delta:percent-previous,fired:false,land:lowMotion.matches?1:52};
    $('tip').classList.remove('show');
  }
  field.addEventListener('contextmenu',e=>e.preventDefault());
  field.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||hold)return;
    $('actionText').textContent=e.pointerType==='touch'?'タップ':'クリック';
    e.preventDefault();
    if(scoreResult){showResult();return}
    if(Math.abs(e.clientX-W/2)>width*.55+6)return;
    aim=pointerAim(e.clientX);field.setPointerCapture(e.pointerId);begin(e.pointerId);
  });
  field.addEventListener('pointermove',e=>{
    if(e.isPrimary&&(!hold||hold.id===e.pointerId))aim=pointerAim(e.clientX);
  });
  field.addEventListener('pointerup',e=>{
    if(hold?.id===e.pointerId){
      if(Math.abs(e.clientX-W/2)>width*.6+10||e.clientY>footY+height*.65)hold=null;
      else {aim=pointerAim(e.clientX);release(e.pointerId)}
    }
  });
  field.addEventListener('pointercancel',()=>hold=null);
  document.addEventListener('keydown',e=>{
    if(modal.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();aim=F.clamp(aim+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.005:.02));
      field.focus({preventScroll:true});return;
    }
    if(e.key==='?'&&!e.repeat){help();return}
    if(e.key==='Escape'){hold=null;return}
    if(e.target.closest('button,a'))return;
    if(e.code==='Space'||e.key==='Enter'){
      e.preventDefault();
      if(!e.repeat){if(scoreResult)showResult();else begin(e.code)}
    }
  });
  document.addEventListener('keyup',e=>{if(!modal.open)release(e.code)});
  window.addEventListener('blur',()=>hold=null);
  window.addEventListener('resize',layout);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){active=false;hold=null;cancelAnimationFrame(frameID)}
    else if(!active){active=true;layout();frameID=requestAnimationFrame(draw)}
  });
  function dismiss(){
    if(modal.open)modal.close();
    dialogMode='';hold=null;
  }
  function popup(mode,html){
    hold=null;dialogMode=mode;panel.innerHTML=html;A.decorate(panel);
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    const focus=panel.querySelector('[data-focus]')||$('close');
    focus.focus({preventScroll:true});
  }
  $('close').onclick=dismiss;
  modal.addEventListener('click',e=>{if(e.target===modal)dismiss()});
  modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  function help(){
    const action=isTouch?'タップ':'クリック';
    popup('help','<h2 id="dialogTitle">遊び方</h2>'+
      '<div class="rules"><div class="rule"><i data-icon="hand"></i><div><strong>点線の外を狙う</strong><p>鉄の厚いところを'+action+'。打った場所が薄くなり、鉄が左右に伸びます。</p></div></div>'+
      '<div class="rule"><i data-icon="mallet"></i><div><strong>長押しで強打</strong><p>押したまま狙い、離すと一打。長く押すほど深くへこみます。打ちすぎに注意。</p></div></div>'+
      '<div class="rule"><i data-icon="sparkles"></i><div><strong>20打以内に仕上げる</strong><p>点線に近いほど再現度が上がります。好きな時に仕上げて、再現度90%以上なら残り1打ごとに25 ptのボーナス。</p></div></div></div>'+
      '<div class="hint">「'+task.name+'」　'+task.tip+'</div>'+
      (!isTouch?'<p class="note">左右キーで狙い、スペースキーで打てます。</p>':'')+
      '<button id="back" class="metal primary" data-focus>鍛冶場に戻る</button>');
    $('back').onclick=dismiss;
  }
  function choose(records=false){
    const title=records?'自己ベスト':'お題を選ぶ';
    let items='';
    tasks.forEach((t,i)=>{
      const b=prefs.bests[t.id];
      const txt=b?b.points.toLocaleString('en-US')+' pt':'--- pt';
      items+='<button class="row '+(i===taskIndex?'selected':'')+'" data-index="'+i+'"><span>'+t.name+
        (t.id.startsWith('daily-')?'<small>'+day.slice(5).replace('-','/')+'</small>':'')+
        '</span><canvas width="144" height="24" aria-hidden="true"></canvas><span>'+txt+
        '<small>'+(b?b.percent.toFixed(1)+'%':'未挑戦')+'</small></span></button>';
    });
    popup('choose','<h2 id="dialogTitle">'+title+'</h2><div class="choices">'+items+'</div>'+
      '<p class="note">お題を選ぶと挑戦できます。<br>記録はこのブラウザに保存されます。</p>');
    panel.querySelectorAll('.row').forEach((row,i)=>{
      A.blade(row.querySelector('canvas'),tasks[i]);
      row.onclick=()=>{if(i===taskIndex&&!scoreResult)dismiss();else change(i)};
    });
  }
  function change(index,same=false){
    if(!used||scoreResult){newRound(index);if(same)tip('新しい鉄を用意した',900);return}
    if(used===F.LIMIT){dismiss();finish();return}
    const next=tasks[(index+tasks.length)%tasks.length];
    const label=same?'やり直す':'お題を変える';
    popup('confirm','<h2 id="dialogTitle">'+label+'？</h2><p>今の鉄は記録に残りません。</p>'+
      '<div class="result-footer"><button class="metal" id="cancel" data-focus>続ける</button><button class="metal primary" id="confirm">'+(same?'やり直す':next.name+'へ')+'</button></div>');
    $('cancel').onclick=dismiss;$('confirm').onclick=()=>newRound(index);
  }
  function finish(){
    if(scoreResult){showResult();return}
    if(!used){tip(isTouch?'鉄をタップして最初の一打！':'鉄をクリックして最初の一打！');return}
    startAudio();
    hold=null;motion=null;particles.length=0;refresh=true;
    const points=F.score(percent,used),old=prefs.bests[task.id];
    const improved=!old||points>old.points;
    scoreResult={points,percent,used,improved,title:F.rank(percent)};
    if(improved){prefs.bests[task.id]={points,percent,used};save()}
    stats();$('finish').lastChild.textContent='結果を見る';
    impact(.4,.18,true);showResult();
  }
  function sharing(){
    const link=new URL('https://xllok.github.io/tetsu-uchi/');
    link.searchParams.set('target',isDaily()?'daily':task.id);
    if(isDaily())link.searchParams.set('day',day);
    link.searchParams.set('beat',scoreResult.points);
    const name=isDaily()?day.slice(5).replace('-','/')+'の日替わり':task.name;
    const text='⚒️ 鉄打ちで「'+name+'」に挑戦！\n'+used+'打で再現度 '+percent.toFixed(1)+'%  '+scoreResult.points.toLocaleString('en-US')+' pt\n称号「'+scoreResult.title+'」\nこの記録、超えられる？ #鉄打ち';
    const intent=new URL('https://twitter.com/intent/tweet');
    intent.searchParams.set('text',text);intent.searchParams.set('url',link.href);
    return {text:text+'\n'+link.href,href:intent.href};
  }
  function showResult(){
    const result=scoreResult,share=sharing();
    const bonus=F.score(percent,used)-Math.round(percent*100);
    const challenge=hasOpponent&&sharedIndex===taskIndex?('挑戦状 '+opponent.toLocaleString('en-US')+' pt　'+(result.points===opponent?'引き分け！':result.points>opponent?'記録を超えた！':'あと'+(opponent-result.points).toLocaleString('en-US')+' pt')):'';
    const message=challenge?challenge:percent>=99.95?'寸分の狂いもない、完璧な仕上がり。':percent>=93?'見事な仕上がり。次は再現度100%へ。':percent>=75?'あと少し。点線からはみ出した部分を狙おう。':task.tip;
    popup('result','<div class="result-art"><div class="kicker">鍛造完了</div><h2 id="dialogTitle">'+task.name+'・'+result.title+'</h2>'+
      '<canvas id="finishedArt" width="400" height="76" aria-label="仕上がった鉄と目標の比較"></canvas></div>'+
      '<div class="match-label">再現度</div><div class="result-score"><b class="figures" aria-label="'+percent.toFixed(1)+'">'+A.figures(percent.toFixed(1))+'</b>%</div>'+
      '<div class="result-info"><span>'+used+' 打</span><b>'+result.points.toLocaleString('en-US')+' pt</b>'+
      (result.improved?'<span class="new">自己ベスト！</span>':'')+'</div>'+
      (bonus?'<p class="new">残り打数ボーナス +'+bonus+' pt 込み</p>':'')+
      '<p class="note">'+message+'</p><div class="result-footer">'+
      '<button class="metal primary" id="again" data-focus>もう一度</button><button class="metal" id="another">次のお題</button>'+
      '<a class="metal share" id="share" target="_blank" rel="noopener noreferrer"><i data-icon="x"></i>結果をXでシェア</a></div>'+
      '<button class="small" id="copy">結果をコピー</button><span aria-live="polite" id="sendFeedback"></span>');
    const out=$('finishedArt'),c=out.getContext('2d');
    const finalShape=document.createElement('canvas');finalShape.width=193;finalShape.height=36;
    A.blade(finalShape,task,shape,true);c.imageSmoothingEnabled=false;
    const span=340*F.lengthOf(shape,task);
    c.drawImage(finalShape,200-span/2,8,span,60);
    strokeGoal(c,200,38,330,53,true);
    $('again').onclick=()=>newRound();$('another').onclick=()=>newRound(taskIndex+1);
    $('share').href=share.href;
    $('copy').onclick=async()=>{
      try{await navigator.clipboard.writeText(share.text);$('copy').textContent='コピーしました'}
      catch{const box=document.createElement('textarea');box.value=share.text;box.setAttribute('aria-label','共有する結果');box.style.width='100%';box.rows=5;$('copy').replaceWith(box);box.select()}
    };
  }
  $('prev').onclick=()=>change(taskIndex-1);
  $('next').onclick=()=>change(taskIndex+1);
  $('choose').onclick=()=>choose(false);
  $('records').onclick=()=>choose(true);
  $('sound').onclick=()=>{prefs.sound=!prefs.sound;save();syncSound();if(prefs.sound){startAudio();impact(.6,0)}};
  $('reset').onclick=()=>change(taskIndex,true);
  $('finish').onclick=finish;$('help').onclick=help;
  syncSound();newRound(taskIndex,false);frameID=requestAnimationFrame(draw);
})();
