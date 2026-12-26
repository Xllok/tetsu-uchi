/* 鉄打ち — billet sections have a fixed order. Compression changes their
   thickness and spreads the stock along the length of the anvil. */
(function (root) {
  'use strict';
  const N = 201, LIMIT = 20;
  const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
  const blank = () => Float64Array.from({length:N}, (_,i) =>
    1 - .115 * Math.pow(Math.abs(i/(N-1)*2-1), 70));
  const average = shape => shape.reduce((a,b)=>a+b,0)/shape.length;
  const unworked = average(blank());
  function strike(shape, x, force=0) {
    const power = .276 + .206 * clamp(force);
    const reach = .090 + .014 * clamp(force);
    for (let i=0; i<N; i++) {
      const d = Math.abs(i/(N-1) - clamp(x))/reach;
      if (d<1) shape[i] = Math.max(.038,shape[i]-power*(.5+.5*Math.cos(Math.PI*d)));
    }
  }
  // A full-strength press and a short tap use the very same model as the player.
  // The modelled templates are reachable, including the shoulders and tips.
  const blueprints = [
    ['dagger','短剣','握りと切っ先を薄く、鍔は厚く残す。',[
      0, 8, 16, 1, 9, 17, 21, 34, 42, 50, 58, 66, 74, 81, 87, 92, 96, 100, [100,.38]]],
    ['knife','出刃包丁','左の柄を細くして、刃元に厚みを。',[
      0, 6, 14, 22, 30, [1,.8], [12,.7], [23,.6], 31, 49, 59, 69, 77, 84, 90, 96, 99, 100]],
    ['kunai','苦無','首元を絞り、右端に向けて薄く。',[
      [0,.6], [12,.8], [22,1], [31,1], [40,1], 17, 27, 35, 43, 66, 73, 79, 85, 89, 94, 97, 100, 100]],
    ['hammer','大槌','左端と右の槌頭を残し、柄を均等に打つ。',[
      6, [13,.7], [21,.7], [29,.7], [37,.7], [45,.7], [53,.7], [61,.7], 8, 17, 26, 35, 44, 53, 62, 83, 84, 95]],
    ['spear','両刃槍','左右の穂先を同じ厚さに仕上げる。',[
      0,0,3,7,13,20, [34,1], [42,.8], [50,.8], [58,.8], [66,1], 40, 50, 60, 80, 87, 93, 97, 100, 100]],
    ['wave','波刃剣','刃の波を一山ずつ、間隔をそろえて。',[
      [0,.7],[9,1],[18,1],5,14,21, [35,.65], 41, [50,.7], 55, [64,.7], 69, [78,.6], 83, 89, 94, 98, 100, 100]],
  ];
  const titles = ['駆け出し','鍛冶見習い','職人','熟練職人','名工','刀匠','神業'];
  function rank(pct) {
    return titles[[40,60,75,85,93,98].filter(cut => pct>=cut).length];
  }
  function score(pct,hits) {
    return Math.round(pct * 100) + (pct>=90 ? (LIMIT-hits)*25 : 0);
  }
  function template(id, name, tip, recipe) {
    const goal = blank();
    for (const hit of recipe) {
      const [x,f=0] = Array.isArray(hit) ? hit : [hit];
      strike(goal,x/100,f);
    }
    const depth = unworked-average(goal);
    return {id, name, tip, goal, depth, recipe};
  }
  const templates = blueprints.map(row=>template(...row));
  function daily(day) {
    let seed = Number(day.replaceAll('-',''))||1;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const recipe = [];
    const n=15+Math.floor(random()*5);
    for(let i=0;i<n;i++) {
      let x = (i+.2+.6*random())/n;
      if(i%4===1) x = clamp(x + random()*.17-.085);
      recipe.push([Math.round(x*100),random()>.5?0:Math.round(random()*10)/10]);
    }
    return template('daily-'+day,'日替わり','毎日ひとつ、みんなに同じお題。',recipe);
  }
  function lengthOf(shape, target) {
    return .79+.21*clamp((unworked-average(shape))/target.depth,0,1.5);
  }
  function thickness(shape,x) {
    const pos = clamp(x)*(N-1);
    const i=Math.floor(pos);
    return shape[i]+(shape[Math.min(i+1,N-1)]-shape[i])*(pos-i);
  }
  // Compare the material above and below the dashed outline. A tiny
  // tolerance lets a well placed finger hit the same scores as a mouse.
  function similarity(shape, target) {
    const diff = (s) => {
      let area = 0;
      for (let i=0;i<N;i++) {
        const delta = Math.abs(s[i]-target.goal[i]);
        area += Math.max(0,delta-.035);
      }
      return area/N + Math.abs(lengthOf(s,target)-1)*.55;
    };
    return Math.round(clamp(1 - diff(shape)/diff(blank()))*1000)/10;
  }
  const api = {N,LIMIT,clamp,blank,strike,average,rank,score,templates,daily,lengthOf,thickness,similarity};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.Forge=api;
})(typeof window==='undefined'?globalThis:window);
