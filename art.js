'use strict';
const Art = (() => {
  const F = Forge;
  const icons = {
    cup:'<path fill="#ae5121" d="M1 3h14v5h-2v2h-3v2H9v1h3v2H4v-2h3v-1H6v-2H3V8H1z"/><path fill="#ffc035" d="M3 1h10v1h3v5h-1v1h-2v1h-3v1H9v3h3v1H4v-1h3v-3H6V9H3V8H1V7H0V2h3z"/><path fill="#201322" d="M1 3h2v3h1v1H2V6H1zm12 0h2v3h-1v1h-2V6h1z"/><path fill="#e78219" d="M10 2h2v4h-1v2h-1v1H8V8h1V6h1zM9 13h3v1H9z"/><path fill="#fff1a9" d="M3 1h10v1H3zM4 3h2v3H4zM4 13h4v1H4z"/>',
    volume:'<path d="M1 6h3V5h1V4h1V3h1V2h2v12H7v-1H6v-1H5v-1H4v-1H1zm10-1h1v1h1v4h-1v1h-1zM13 2h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1V4h-1z"/>',
    muted:'<path d="M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0zm10 0h2v1h1v1h1V7h1V6h1v2h-1v1h-1v1h1v1h1v1h-2v-1h-1v-1h-1v1h-1v1H9v-1h1v-1h1V9h1V8h-1V7h-1z"/>',
    help:'<path d="M4 1h8v1h1v1h1v4h-1v1h-2v1H9v2H6V8h1V7h2V6h2V4h-1V3H6v1H5v2H2V3h1V2h1zm2 12h3v3H6z"/>',
    left:'<path d="M6 0h2v4H6v2H4v2h2v2h2v4H6v-2H4v-2H2V8H0V6h2V4h2V2h2z"/>',
    right:'<path transform="translate(8) scale(-1 1)" d="M6 0h2v4H6v2H4v2h2v2h2v4H6v-2H4v-2H2V8H0V6h2V4h2V2h2z"/>',
    reset:'<path d="M7 1h5v1h2v2h1v2h1v5h-1v2h-2v1h-2v1H5v-1H3v-1H2v-2h3v1h2v1h3v-1h2v-2h1V6h-1V5h-1V4H6v1H5v1h2v2H0V1h2v3h1V3h1V2h3z"/>',
    hand:'<path fill="#11131e" d="M4 0h4v4h3v1h2v1h2v7h-1v3H5v-2H4v-1H3v-2H2v-1H1V7h3z"/><path d="M5 1h2v7h1V5h2v3h1V6h1v2h1V7h1v5h-1v2H6v-1H5v-2H4v-1H3V9H2V8h2v1h1z"/>',
    shine:'<path d="M7 0h2v5h2v2h5v2h-5v2H9v5H7v-5H5V9H0V7h5V5h2z"/>',
    sparkles:'<path d="M6 2h1v3h1v2h2v1h2v1h-2v1H8v2H7v3H6v-3H5v-2H3V9H1V8h2V7h2V5h1zm6-2h1v2h2v1h-2v2h-1V3h-2V2h2zm1 11h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/>',
    close:'<path d="M0 0h3v2h2v2h2v2h2V4h2V2h2V0h3v3h-2v2h-2v2h-2v2h2v2h2v2h2v3h-3v-2h-2v-2H9v-2H7v2H5v2H3v2H0v-3h2v-2h2V9h2V7H4V5H2V3H0z"/>',
    mallet:'<path fill="#99542f" d="M1 13h2v-2h2V9h2V7h2V5h2v4H9v2H7v2H5v2H3v1H1z"/><path fill="#ecad64" d="M0 13h1v-1h1v-1h1v-1h1V9h1V8h1V7h2v2H7v1H6v1H5v1H4v1H3v1H2v1H0z"/><path fill="#8595b3" d="M4 3h2V1h3v2h2v2h2v2h2v2h1v2h-2v2h-3v-2H9V9H7V7H5V5H4z"/><path fill="#e4ecfa" d="M4 3h2V1h2v2H7v1H6v1H4zM10 9h2V7h2v2h-1v1h-1v1h-2z"/><path fill="#ffba58" d="M7 6h1V5h1V4h2v2h-1v1H9v1H7z"/>',
    x:'<path fill-rule="evenodd" d="M.5 1h4.8l3.53 4.74L13.02 1h1.76L9.62 6.85 15.6 15h-4.8L7 9.85 2.45 15H.69l5.5-6.25zm2.55 1.25 8.36 11.5h1.62L4.68 2.25z"/>'
  };
  function icon(name){
    const box=(name==='left'||name==='right')?'8 14':'16 16';
    return '<svg aria-hidden="true" viewBox="0 0 '+box+'">'+icons[name]+'</svg>';
  }
  function decorate(parent){
    parent.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  }
  const numerals = [
    ['011110','110011','110011','110011','110011','110011','110011','011110'],
    ['0011','0111','0011','0011','0011','0011','0011','0011'],
    ['011110','110011','000011','000110','001100','011000','110000','111111'],
    ['111110','000011','000011','011110','000011','000011','110011','011110'],
    ['000110','001110','011110','110110','110110','111111','000110','000110'],
    ['111111','110000','110000','111110','000011','000011','110011','011110'],
    ['011110','110000','110000','111110','110011','110011','110011','011110'],
    ['111111','000011','000011','000110','001100','001100','011000','011000'],
    ['011110','110011','110011','011110','110011','110011','110011','011110'],
    ['011110','110011','110011','110011','011111','000011','000011','011110'],
    ['00','00','00','00','00','00','11','11']
  ];
  function figures(n){
    return [...String(n)].map(char=>{
      const lines=numerals[char==='.'?10:Number(char)];
      let path='';
      lines.forEach((r,y)=>[...r].forEach((v,x)=>{if(v==='1')path+='M'+x+' '+y+'h1v1h-1z'}));
      return '<svg aria-hidden="true" viewBox="0 0 '+lines[0].length+' 8"><path d="'+path+'"/></svg>';
    }).join('');
  }
  // A small smith's reference render, forged from the same sampled section
  // profile as the main playfield. The hilt, ferrule and guard are decoration.
  function blade(canvas,target,shape=target.goal,finished=false){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,cy=h/2;
    ctx.clearRect(0,0,w,h);
    const r=(x,y,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,a,b)};
    const edge='#0a1120';
    const start=3, end=w-4, id=target.id;
    const guard={dagger:.267,knife:.354,wave:.267,kunai:.442}[id];
    const gold=['#533320','#b26328','#ffca59','#fff6b2','#ee9429','#673425'];
    for(let i=start;i<=end;i++){
      const x=(i-start)/(end-start),k=Math.max(1,Math.round(F.thickness(shape,x)*(h/2-2)));
      const handle=!finished&&(x<guard-.018||(id==='hammer'&&x<.65)||(id==='spear'&&x>.355&&x<.645));
      const d=handle?Math.max(2,Math.min(k+1,4)):k;
      r(i,cy-d-1,1,d*2+2,edge);
      if (handle) {
        const tint=id==='knife'||id==='hammer'?['#784627','#bf7841','#e7a465']:['#47212a','#a03828','#e85b36'];
        const line=Math.floor((i-start)%6);
        r(i,cy-d,1,d*2,tint[0]);
        r(i,cy-d,1,d+1,tint[1]);
        r(i,cy-d,1,1,tint[2]);
        for(let j=-d;j<d;j++) if((line+Math.floor((j+6)*.62))%6<2)r(i,cy+j,1,1,j<0?'#292337':'#110f1e');
      } else {
        const g=i%38,flash=(g>10&&g<15)||g===17;
        r(i,cy-d,1,d*2,flash?'#c5e3f4':'#94afcf');
        r(i,cy-d,1,d,flash?'#f9ffff':'#dceaf3');
        r(i,cy-d,1,1,'#fffced');
        if(d>2)r(i,cy,1,1,flash?'#8da8c4':'#5f789a');
        if(d>1)r(i,cy+d-1,1,1,'#e9faff');
        if(d>4)r(i,cy+d-2,1,1,'#7391ac');
      }
    }
    if(finished)return;
    function band(pos,half,wide) {
      const x=Math.floor(start+(end-start)*pos);
      r(x-wide-1,cy-half-1,2*wide+2,half*2+2,edge);
      for(let k=-half;k<half;k++){
        const n=Math.floor((k+half)*6/(2*half));
        r(x-wide,cy+k,wide*2,1,gold[[3,2,1,4,2,1][n]]);
      }
      r(x-wide,cy-half,1,half*2,'#ffe385');
      r(x+wide-1,cy-half,1,half*2,'#a6652b');
    }
    if(guard){band(.012,5,2);band(guard-.045,5,2);band(guard,11,2);band(guard+.029,6,2)}
    if(id==='hammer'){band(.018,6,2);band(.64,6,2);band(.71,10,2);band(.95,8,2)}
    if(id==='spear'){band(.355,6,2);band(.645,6,2)}
  }
  function hammer(){
    const plate=document.createElement('canvas');plate.width=100;plate.height=48;
    const c=plate.getContext('2d');
    const px=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const frame='#090c17',rust='#793820';
    function rows(x,y,w,colors){colors.forEach((col,i)=>px(x,y+i,w,1,col))}
    // Oiled wooden shaft and a separate leather-bound grip.
    px(12,19,85,11,frame);px(96,20,3,9,frame);
    rows(23,20,74,['#fcad57','#e88a43','#bf5a2b','#a84021','#b95527','#a24622','#83321c','#551e1b','#32141b']);
    px(29,22,18,1,'#df7131');px(41,25,15,1,'#803021');px(35,26,9,1,'#a84720');
    px(60,18,33,13,frame);
    for(let i=0;i<5;i++){
      const x=60+i*6;
      for(let j=0;j<11;j++){
        px(x+2-Math.floor(j/4),19+j,5,1,['#c16b38','#a64c2e','#80331e','#793421','#652923','#582123','#542022','#411a1d','#32171e','#2a141c','#693429'][j]);
      }
      px(x+3,19,3,1,'#d68941');
    }
    function cuff(x,w){
      px(x-1,17,w+2,15,frame);
      rows(x,18,w,['#fff3a4','#f8b74c','#ffc966','#df8432','#a55726','#af5b29','#a15326','#82381b','#722a16','#5f241c','#672924','#ce662c','#ffba48']);
      px(x,18,1,12,'#924322');px(x+1,19,1,5,'#ffdf83');
    }
    cuff(55,5);cuff(91,5);cuff(32,6);
    // Stepped iron silhouette, lighter front plane, dark machined side.
    px(3,1,24,46,frame);px(1,3,28,12,frame);px(2,14,28,18,frame);px(1,32,29,13,frame);
    px(0,5,30,8,frame);px(0,34,31,9,frame);
    px(4,3,22,41,'#222636');
    px(2,5,26,7,'#6c7691');px(4,3,22,2,'#dce2ee');
    px(3,5,16,2,'#acb9d1');px(4,3,14,1,'#fff9df');px(2,6,2,5,'#fff1cf');
    px(4,7,3,4,'#bcbed0');px(7,7,11,4,'#858ca6');px(15,8,3,3,'#646e8b');
    px(21,5,5,7,'#404760');px(26,6,2,5,'#2a3048');px(23,4,3,1,'#afb8cb');
    px(3,11,16,1,'#606785');px(4,12,22,1,'#181a2a');px(5,13,20,1,'#080c18');
    px(5,14,21,18,'#151924');px(4,16,19,15,'#484f68');px(4,16,14,14,'#606783');
    px(5,14,12,2,'#767f98');px(4,16,2,13,'#9c9ead');px(4,23,1,6,'#d6885a');
    px(19,15,8,15,'#2a2d42');px(21,15,6,3,'#37384b');px(26,19,2,10,'#191d2d');
    px(6,28,12,3,'#494d66');px(5,30,16,1,'#292e42');px(5,31,21,1,'#0c1021');
    // Bronze diamond inlay.
    for(let j=-5;j<=5;j++){
      const w=5-Math.abs(j);
      px(12-w,22+j,2*w+1,1,frame);
      if(w>0)px(13-w,22+j,2*w-1,1,j<=0?'#ffd278':'#c26a28');
      if(w>2)px(15-w,22+j,2*w-5,1,'#653424');
    }
    px(12,21,1,2,'#ffde89');px(22,20,2,3,'#191d2e');px(22,20,2,1,'#666680');
    px(3,33,25,9,'#51546a');px(5,32,20,1,'#aaa1a7');
    px(2,35,17,6,'#757589');px(3,34,17,1,'#9a93a1');px(5,33,12,2,'#c2bdbe');
    px(2,35,2,6,'#ffc58a');px(4,35,2,5,'#ceb9ac');px(6,36,2,3,'#a7a2ad');
    px(20,34,6,6,'#343548');px(26,35,3,6,'#222639');
    px(3,39,16,2,'#b36a47');px(8,38,2,1,'#ce7454');px(6,40,9,1,'#e3854e');
    px(3,41,25,1,'#c46132');px(4,42,23,1,'#ff8c3f');px(5,43,21,2,'#ffd06b');
    px(5,43,11,1,'#fff2af');px(18,42,5,2,'#feae56');px(24,42,3,1,'#ab4626');
    for(const [x,y] of [[9,9],[11,8],[16,17],[7,25],[8,26],[13,29],[23,25],[17,36],[9,37],[19,7]]){
      px(x,y,1,1,'#28293f');px(x,y+1,1,1,'#b99d83');
    }
    return plate;
  }
  function rand(x,y){
    let n = Math.imul(x+407,217645199)^Math.imul(y+773,87172891);
    n = Math.imul(n^(n>>>13),687282911);
    return ((n^(n>>>15))>>>0)/4294967296;
  }
  const palettes=[
    [[106,14,11],[183,22,5],[240,40,4],[255,73,5],[255,114,8],[255,154,15],[255,191,28],[255,218,60],[255,237,108],[255,249,174]],
    [[66,10,15],[132,16,13],[181,25,7],[227,42,4],[248,65,6],[255,88,6],[255,110,10],[255,137,16],[255,169,30],[255,191,45]]
  ];
  // Draw the luminous interior, oxidation and bevels in material space.
  function heatSteel(plate,shape,hits,flashX,flash) {
    const w=plate.width,h=plate.height, c=plate.getContext('2d');
    const img=c.createImageData(w,h), data=img.data;
    const cooling=.69*Math.pow(hits/F.LIMIT,1.6);
    for(let x=0;x<w;x++) {
      const t=x/(w-1),extent=Math.max(1,Math.round((h/2)*F.thickness(shape,t)));
      const edge=Math.min(x,w-1-x);
      const heat=flash*Math.max(0,1-Math.abs(t-flashX)*7);
      const sparkle=rand(x,0);
      for(let y=-extent;y<extent;y++){
        const v=y/extent,bot=extent-1-y,top=y+extent;
        const cloud=rand(x>>3,(y+40)>>2)*.44+rand(x>>2,(y+40)>>1)*.34+rand(x,y)*.22;
        const scale=rand(x+1,y-2),fleck=rand(x>>1,y);
        let intensity=7.9-5.55*(v+.04)**2+(cloud-.5)*2.1+heat*4-1.6*Math.pow(Math.abs(t*2-1),6);
        if(top<3)intensity+=top===0?-.1:2.7;
        if(y===-extent+Math.max(1,Math.floor(.17*extent)))intensity+=2.55;
        if(bot<4)intensity-=.90;
        if(bot===0)intensity=1.9+cloud;
        if(edge<6)intensity-=(6-edge)*.49;
        if(edge===0)intensity=2.2+sparkle;
        if((scale>.973||fleck<.018)&&top>1&&bot>0)intensity-=.7+cloud*1.8;
        if((fleck<.011&&scale<.61)||(scale<.008&&cloud<.46))intensity-=2.25;
        if(scale>.991)intensity+=.95;
        const p=F.clamp(Math.floor(intensity),0,9);
        const off=((y+h/2)*w+x)*4;
        for(let k=0;k<3;k++)data[off+k]=palettes[0][p][k]*(1-cooling)+palettes[1][p][k]*cooling;
        data[off+3]=255;
      }
    }
    c.putImageData(img,0,0);
  }
  return {decorate,icon,figures,blade,hammer,heatSteel};
})();
