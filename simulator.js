const data=window.HOPEFUL_DATA, horses=data.horses, $=id=>document.getElementById(id);
const R=115, half=Math.PI*R, lap=520+2*half, finishStation=260+half+210;
const firstDistance=192, raceDistance=2500;
const mod=(a,b)=>(a%b+b)%b, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function center(s){
 s=mod(s,lap);
 if(s<260)return [210+s,175];
 if(s<260+half){let a=-Math.PI/2+(s-260)/R;return [470+R*Math.cos(a),290+R*Math.sin(a)]}
 if(s<520+half)return [470-(s-260-half),405];
 let a=Math.PI/2+(s-520-half)/R;return [210+R*Math.cos(a),290+R*Math.sin(a)];
}
function nearest(x,y){
 let tx=clamp(x,210,470), a=clamp(Math.atan2(y-290,x-470),-Math.PI/2,Math.PI/2);
 let b=Math.atan2(y-290,x-210);if(b<Math.PI/2)b+=2*Math.PI;b=clamp(b,Math.PI/2,3*Math.PI/2);
 let c=[[tx,175,tx-210],[tx,405,260+half+470-tx],[470+R*Math.cos(a),290+R*Math.sin(a),260+R*(a+Math.PI/2)],[210+R*Math.cos(b),290+R*Math.sin(b),520+half+R*(b-Math.PI/2)]];
 return c.reduce((p,q)=>(q[0]-x)**2+(q[1]-y)**2<(p[0]-x)**2+(p[1]-y)**2?q:p)[2];
}
const levels=[[0,5.24],[28,5.3],[260,4.1],[440,2.4],[620,.65],[741,0],[751,.05],[816,2.25],[831,2.25],[881,2.8],[1062,4.4],[1180,5.05],[lap,5.24]];
// The Arima start is on the outer turf, about 192 m before the first
// passage of the home turn (A course). Geometry is schematic.
const joinStation=nearest(500,180);
const joinPoint=center(joinStation);
const innerSpan=lap+mod(finishStation-joinStation,lap);
function routePoint(d){
 if(d<firstDistance){
  let t=.48+.52*clamp(d/firstDistance,0,1),u=1-t;
  let x=u*u*u*238+3*u*u*t*320+3*u*t*t*422+t*t*t*500;
  let y=u*u*u*96+3*u*u*t*98+3*u*t*t*145+t*t*t*180;
  x+=(joinPoint[0]-500)*t**4;y+=(joinPoint[1]-180)*t**4;
  return [x,y,height(nearest(x,y))];
 }
 let s=joinStation+(clamp(d,firstDistance,raceDistance)-firstDistance)/(raceDistance-firstDistance)*innerSpan;
 let p=center(s);return [p[0],p[1],height(s)];
}
function heightAtDistance(d){return routePoint(d)[2]}
function height(s){
 s=mod(s,lap);let n=levels.length;
 const sec=j=>(levels[j+1][1]-levels[j][1])/(levels[j+1][0]-levels[j][0]);
 const slope=j=>{if(j<=0||j>=n-1)return 0;let u=sec(j-1),v=sec(j);return u*v<=0?0:2*u*v/(u+v)};
 for(let i=0;i<n-1;i++){let [a,ha]=levels[i],[b,hb]=levels[i+1];if(s<=b){let t=(s-a)/(b-a),m0=slope(i)*(b-a),m1=slope(i+1)*(b-a);return clamp((2*t**3-3*t**2+1)*ha+(t**3-2*t**2+t)*m0+(-2*t**3+3*t**2)*hb+(t**3-t**2)*m1,0,5.3)}}
 return 5.24;
}
function project(x,y,h){return [x*.93+(y-280)*.22+40,(y-90)*.68+65-h*6]}
function path(pts){return pts.length?'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L'):''}
function cubic(a,b,c,d,n=50){return Array.from({length:n+1},(_,i)=>{let t=i/n,u=1-t;return [u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t**3*d[0],u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t**3*d[1]]})}
function baseIso(){
 let inner=Array.from({length:501},(_,i)=>center(lap*i/500));
 let outer=[[70,405],...Array.from({length:60},(_,i)=>[70+34*(i+1)/60,405-155*(i+1)/60]),...cubic([104,250],[112,215],[120,155],[180,120]),...cubic([180,120],[198,108],[218,100],[238,96]),...cubic([238,96],[320,98],[422,145],[500,180])];
 let surfaces=[],walls=[];
 for(let [pts,w,col] of [[inner,24,'#508e62'],[outer,36,'#66ad72'],[inner.map(([x,y],i)=>{let s=lap*i/500,p=center(s),q=center(s+.5),r=center(s-.5),dx=q[0]-r[0],dy=q[1]-r[1],n=Math.hypot(dx,dy)||1;return [p[0]-dy/n*21,p[1]+dx/n*21]}),18,'#a18a68']]){
  let a=[],b=[];
  for(let i=0;i<pts.length;i++){let p=pts[Math.max(0,i-1)],q=pts[Math.min(pts.length-1,i+1)],dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy)||1,[x,y]=pts[i];
   let h=height(nearest(x,y));a.push(project(x-dy/n*w/2,y+dx/n*w/2,h));b.push(project(x+dy/n*w/2,y-dx/n*w/2,h));}
  for(let side of [a,b]){let low=side.map(([x,y])=>[x,y+38]);walls.push('<path d="'+path([...side,...low.reverse()])+'Z" fill="#204c40" stroke="#356655" stroke-width=".7"/>');
   for(let z of [10,20,30])walls.push('<path d="'+path(side.map(([x,y])=>[x,y+z]))+'" fill="none" stroke="#427461" stroke-width=".7"/>');}
  surfaces.push('<path d="'+path([...a,...b.reverse()])+'Z" fill="'+col+'" stroke="#a1c9a3" stroke-width="1"/>');
 }
 let [hx,hy]=project(238,96,5.3),[lx,ly]=project(350,405,0);
 $('isoBase').innerHTML=walls.join('')+surfaces.join('')+'<g font-size="12" font-weight="700"><circle cx="'+hx+'" cy="'+hy+'" r="4" fill="#ffe076"/><text x="'+(hx+7)+'" y="'+(hy-12)+'" fill="#ffe076">最高 5.3m</text><circle cx="'+lx+'" cy="'+ly+'" r="4" fill="#55dfce"/><text x="'+(lx+7)+'" y="'+(ly+17)+'" fill="#55dfce">最低 0m</text></g>';
}
function initial(h){
 if(h.scenario)return {front:h.scenario.front,finish:h.scenario.finish,lane:Math.round((1+5*(h.num-1)/(horses.length-1))*10)/10,form:0.6+(h.scenario.finish-60)/200};
 let weight=0,front=0,fin=0,form=0;
 h.past.forEach((p,i)=>{let w=1/(i+1),den=Math.max(1,p.fieldSize-1),f=1-(p.corners[0]-1)/den,gain=(p.corners[p.corners.length-1]-p.place)/den;
  front+=w*clamp(f,0,1);fin+=w*clamp(.5+gain*1.6,0,1);form+=w*(1-(p.place-1)/den);weight+=w;});
 return {front:Math.round(100*front/weight),finish:Math.round(100*fin/weight),lane:Math.round((1+5*(h.num-1)/(horses.length-1)) *10)/10,form:form/weight};
}
const defaults=horses.map(initial);let settings=defaults.map(x=>({...x})),selected=0,time=0,playing=false,last=0,model=[],hasRun=false;
function styleInfo(h,i){
 if(h.scenario){let f=h.scenario.front,k=h.scenario.finish;return {style:f>=85?'逃げ':f>=60?'先行':f>=40?'差し':'追込',kick:k>=65?'差し脚':'持続型',n:0,g:0};}
 let w=0,lead=0,gain=0,forward=0;
 h.past.forEach((p,j)=>{let v=1/(j+1),den=Math.max(1,p.fieldSize-1);w+=v;lead+=v*(p.corners[0]===1?1:0);gain+=v*(p.corners[p.corners.length-1]-p.place)/den;forward+=v*(p.corners[p.corners.length-1]-1)/den;});
 let f=defaults[i].front/100,g=gain/w;
 let style=lead/w>=.5?'逃げ':f>=.70?'先行':f>=.35?'差し':'追込';
 let kick=g>=.12?'差し脚':forward/w<=.35&&g>=-.12?'粘り':g<-.12?'順位後退傾向':'持続型';
 return {style,kick,n:h.past.length,g};
}
const styles=horses.map(styleInfo);
function calculate(){
 let pace=$('pace').value,base=[12.7,11.2,11.8,12.2,12.4,12.3,12,11.7,11.7,12.4];
 if(pace==='slow')base=[13.1,11.7,12.1,12.4,12.6,12.4,11.9,11.4,11.3,11.9];
 if(pace==='fast')base=[12.4,10.9,11.4,11.9,12.1,12.2,12.2,12.1,12.3,12.8];
 model=settings.map((h,i)=>{
  let f=h.front/100,k=h.finish/100,penalty=pace==='fast'?Math.max(0,f-.5)*1.4:pace==='slow'?Math.max(0,.5-f)*1.1:0;
  let target=120.4+(0.6-h.form)*3.2+(0.5-k)*1.2+penalty;
  let sec=base.map((v,j)=>v+(0.5-f)*(j<3?.55:0)+(0.5-k)*(j>=7?.65:0));
  target*=1.25;sec=sec.map(v=>v*1.25);let sum=sec.reduce((a,b)=>a+b,0);sec=sec.map(v=>v+(target-sum)/10);
  let cumulative=[0];sec.forEach(v=>cumulative.push(cumulative[cumulative.length-1]+v));
  return {sec,cumulative,total:cumulative[10]};
 });
 drawFinal();
}
function packOrientation(d){
 let a=routePoint(Math.max(0,d-.5)),b=routePoint(Math.min(raceDistance,d+.5));
 let s=nearest(a[0],a[1]);
 let right=b[0]>=a[0];
 if(data.race.direction==='左')right=!right;
 let section=d<firstDistance?'外回り・発走直後':s<260?'向こう正面':s<260+half?'3・4角':s<520+half?'正面':'1・2角';
 return {right,section};
}
function drawFinal(){
 if(!hasRun||time<Math.max(...model.map(m=>m.total))-1e-6){$('finalFive').innerHTML=Array.from({length:5},(_,k)=>'<button disabled><b>'+(k+1)+'着</b><small>—</small></button>').join('');return;}
 let order=model.map((m,i)=>i).sort((a,b)=>model[a].total-model[b].total),best=model[order[0]].total;
 $('finalFive').innerHTML=order.slice(0,5).map((i,k)=>{let fc=frameColor(horses[i].frame);return '<button data-i="'+i+'"><b>'+(k+1)+'着 <span class="horseBadge" style="background:'+fc[0]+';color:'+fc[1]+'">'+horses[i].num+'</span></b>'+esc(horses[i].name)+'<small>'+fmt(model[i].total)+' · '+(k===0?'先頭':'+'+(model[i].total-best).toFixed(1)+'秒')+'</small></button>'}).join('');
 $('finalFive').querySelectorAll('button').forEach(b=>b.onclick=()=>select(+b.dataset.i));
}
function laneAt(i,d){
 let h=settings[i],gate=1+5*(horses[i].num-1)/(horses.length-1);
 let f=clamp(d/600,0,1),lane=gate*(1-f)+h.lane*f;
 if(d>1500)lane=clamp(lane+(d-1500)/1000*(.5-h.front/100)*2,1,6);
 return lane;
}
function position(i,d){
 let p=routePoint(d),a=routePoint(Math.max(0,d-.5)),b=routePoint(Math.min(raceDistance,d+.5));
 let dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;
 let off=(3.5-laneAt(i,d))*3.2;return [p[0]-dy/n*off,p[1]+dx/n*off,p[2]];
}
function progress(i,t){
 let m=model[i];if(t>=m.total)return 2500;
 let j=0;while(j<9&&t>=m.cumulative[j+1])j++;
 return clamp(j*250+(t-m.cumulative[j])/m.sec[j]*250,0,2500);
}
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors=['#55dfce','#ffcf62','#f18493','#a99cff','#81c7ff','#ffad73'];
const color=i=>colors[i%colors.length];
function frameColor(frame){
 return ([['#ffffff','#172630'],['#222222','#ffffff'],['#d73737','#ffffff'],['#2373ce','#ffffff'],['#f3d339','#172630'],['#22834b','#ffffff'],['#ef8b29','#172630'],['#f19bb5','#172630']])[frame-1]||['#b7d0d6','#172630'];
}
const sparkColors=['#f5ffff','#9eafc4','#ff6464','#52a5ff','#ffe25b','#55e899','#ffa64a','#ff9cc6'];
function drawMap(ds){
 const leaders=ds.map((d,i)=>({d,i})).sort((a,b)=>b.d-a.d||(a.d===2500&&b.d===2500?model[a.i].total-model[b.i].total:horses[a.i].num-horses[b.i].num));
 const featured=new Set([...leaders.slice(0,hasRun&&time>0?5:0).map(p=>p.i),selected]);
 for(let iso of [false,true]){
  const view=p=>iso?project(p[0],p[1],p[2]):p;
  let mark=[],badges=[],occupied=[];
  let order=ds.map((d,i)=>({d,i})).sort((a,b)=>(a.i===selected?1:0)-(b.i===selected?1:0));
  for(let {d,i} of order){
   let [x,y]=view(position(i,d)),active=i===selected;
   mark.push('<g data-i="'+i+'" role="button" tabindex="0" style="cursor:pointer"><title>'+horses[i].num+'番 '+esc(horses[i].name)+'</title><circle cx="'+x+'" cy="'+y+'" r="10" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="'+(active?6:3.5)+'" fill="'+(active?'#ffe076':sparkColors[horses[i].frame-1])+'" stroke="#102630" stroke-width="1.2"/>');
   if(featured.has(i)){
    let [fill,fg]=frameColor(horses[i].frame),lx=x,ly=y;
    const candidates=[[0,-24],[0,24],[24,-16],[-24,-16],[26,16],[-26,16],[0,-46],[0,46],[40,-34],[-40,-34]];
    for(let [ox,oy] of candidates){
     let tx=clamp(x+ox,13,iso?677:612),ty=clamp(y+oy,iso?13:68,iso?337:462);
     if(occupied.every(p=>Math.hypot(tx-p[0],ty-p[1])>=24)){lx=tx;ly=ty;break}
    }
    occupied.push([lx,ly]);
    badges.push('<g data-i="'+i+'" role="button" tabindex="0" style="cursor:pointer"><title>'+horses[i].num+'番 '+esc(horses[i].name)+'</title><path d="M'+x+' '+y+' L'+lx+' '+ly+'" fill="none" stroke="'+(active?'#ffe076':fill)+'" stroke-width="1.7" stroke-dasharray="3 3"/><circle cx="'+lx+'" cy="'+ly+'" r="11" fill="'+fill+'" stroke="'+(active?'#ffe076':'#80969d')+'" stroke-width="'+(active?2.8:1.4)+'"/><text x="'+lx+'" y="'+(ly+4)+'" text-anchor="middle" font-size="12" font-weight="800" fill="'+fg+'">'+horses[i].num+'</text></g>');
   }
   mark.push('</g>');
  }
  let trails=[];
  if($('showSparks').checked&&hasRun){
   ds.forEach((d,i)=>{
    if(d<=0)return;
    let col=sparkColors[horses[i].frame-1],tail=Math.min(d,26),parts=3;
    for(let k=0;k<parts;k++){
     let lo=d-tail+tail*k/parts,hi=d-tail+tail*(k+1)/parts;
     let pts=Array.from({length:5},(_,j)=>view(position(i,lo+(hi-lo)*j/4)));
     trails.push('<path d="'+path(pts)+'" fill="none" stroke="'+col+'" stroke-width="'+(5+k*.8)+'" opacity="'+(.035+k*.025)+'" stroke-linecap="round"/>');
     trails.push('<path d="'+path(pts)+'" fill="none" stroke="'+col+'" stroke-width="'+(1.3+k*.5)+'" opacity="'+(.16+k*.18)+'" stroke-linecap="round"/>');
    }
    let [x,y]=view(position(i,d));
    // Short, branching radial sparks form a flickering flower around each horse.
    for(let k=0;k<8;k++){
     let a=k*Math.PI/4+i*.7+Math.sin(time*3+i)*.12;
     let pulse=.5+.5*Math.sin(time*12+i*2+k*1.7);
     let r=5+7*pulse,dx=Math.cos(a),dy=Math.sin(a);
     let mx=x+dx*r*.65,my=y+dy*r*.65;
     let ex=x+dx*r,ey=y+dy*r;
     let branch=2+2*pulse,alpha=.35+.6*pulse;
     trails.push('<path d="M'+x+' '+y+' Q'+mx+' '+my+' '+ex+' '+ey+' M'+mx+' '+my+' l'+(Math.cos(a+.65)*branch)+' '+(Math.sin(a+.65)*branch)+'" fill="none" stroke="'+col+'" stroke-width="1.2" stroke-linecap="round" opacity="'+alpha+'"/><circle cx="'+ex+'" cy="'+ey+'" r="'+(.6+ .7*pulse)+'" fill="#fff5ce" opacity="'+alpha+'"/>');
    }
    trails.push('<circle cx="'+x+'" cy="'+y+'" r="2" fill="#fff6dc"/>');
   });
  }
  for(let [lo,hi,col] of ($('showTrail').checked?[[0,Math.min(ds[selected],firstDistance),'#55dfce'],[firstDistance,ds[selected],'#ffe076']]:[])){
   if(hi<=lo)continue;let count=Math.max(2,Math.ceil((hi-lo)/8)),pts=Array.from({length:count+1},(_,i)=>view(position(selected,lo+(hi-lo)*i/count)));
   trails.push('<path d="'+path(pts)+'" fill="none" stroke="'+col+'" stroke-width="4" stroke-linecap="round"/>');
  }
  $(iso?'isoTrail':'planTrail').innerHTML=trails.join('');
  let marks=$(iso?'isoMarks':'planMarks');marks.innerHTML=mark.join('')+badges.join('');
  marks.querySelectorAll('g[data-i]').forEach(g=>{g.onpointerdown=()=>select(+g.dataset.i);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(+g.dataset.i)}}});
 }
}
function drawPack(ds){
 const order=ds.map((d,i)=>({d,i})).sort((a,b)=>b.d-a.d||(time>0?model[a.i].total-model[b.i].total:horses[a.i].num-horses[b.i].num));
 const leader=order[0].d,finished=ds.every(d=>d>=2500),bestTime=Math.min(...model.map(m=>m.total));
 const orient=packOrientation(leader),sign=orient.right?-1:1;
 $('packDirection').textContent=orient.section+' · 進行方向 '+(orient.right?'→':'←')+' · 先頭差を拡大';
 const spread=finished?Math.max(...model.map(m=>m.total))-bestTime:leader-order[order.length-1].d;
 const W=Math.max(280,$('pack').getBoundingClientRect().width||900);
 const span=finished?Math.max(1,Math.ceil(spread*2)/2):Math.max(40,Math.ceil(spread/20)*20),left=38,right=W-23;
 const frontX=orient.right?right:left;
 let lanes=Array.from({length:6},()=>[]);
 for(let r=0;r<order.length;r++){let {d,i}=order[r],lane=Math.round(laneAt(i,d))-1,gap=finished?model[i].total-bestTime:leader-d,x=frontX+sign*gap/span*(right-left);
  let row=lanes[clamp(lane,0,5)],level=0;
  while(row.some(p=>p.level===level&&Math.abs(p.x-x)<30))level++;
  row.push({i,x,level,rank:r+1,d});
 }
 let out=[],y=35;
 for(let k=0;k<6;k++){let row=lanes[k],levels=Math.max(1,...row.map(p=>p.level+1)),height=levels*28+4;
  out.push('<rect x="'+left+'" y="'+y+'" width="'+(right-left+17)+'" height="'+height+'" rx="4" fill="'+(k%2?'#18333e':'#1b3943')+'"/><text x="3" y="'+(y+height/2+4)+'" class="maptext">'+(k===0?'内1':k===5?'外6':k+1)+'</text>');
  for(let p of row){let cy=y+16+p.level*28,active=p.i===selected,[fill,fg]=frameColor(horses[p.i].frame);
   let gap=finished?(model[p.i].total-bestTime).toFixed(1)+'秒':(leader-p.d).toFixed(1)+'m';
   out.push('<g data-i="'+p.i+'" style="cursor:pointer"><title>'+horses[p.i].num+'番 '+esc(horses[p.i].name)+' · 先頭との差 '+gap+'</title><circle cx="'+p.x+'" cy="'+cy+'" r="13" fill="'+fill+'" stroke="'+(active?'#ffe076':'#81959b')+'" stroke-width="'+(active?3:1.2)+'"/><text x="'+p.x+'" y="'+(cy+5)+'" text-anchor="middle" font-size="14" font-weight="800" fill="'+fg+'">'+horses[p.i].num+'</text></g>');
  }
  y+=height+3;
 }
 let tickStep=W<520?span/2:finished?span/4:span<=80?20:span<=240?40:100;
 for(let gap=0;gap<=span+1e-8;gap+=tickStep){let x=frontX+sign*gap/span*(right-left);out.push('<text x="'+x+'" y="20" text-anchor="middle" class="maptext">'+(gap===0?'先頭':finished?gap.toFixed(2)+'秒差':gap+'m差')+'</text>');}
 $('pack').setAttribute('viewBox','0 0 '+W+' '+(y+5));$('pack').innerHTML=out.join('');
 $('pack').querySelectorAll('g[data-i]').forEach(g=>g.onclick=()=>select(+g.dataset.i));
 let chosen=order.findIndex(p=>p.i===selected),gap=leader-ds[selected];
 $('packStatus').textContent=time===0?'発走前 · 同じ地点からスタート':horses[selected].num+'番 · '+(chosen+1)+'位 · 先頭との差 '+(finished?(model[selected].total-bestTime).toFixed(1)+'秒':gap.toFixed(1)+'m')+(ds[selected]>=2500?' · ゴール '+fmt(model[selected].total):'');
}
function profile(d){
 let first1000=Math.min(...model.map(m=>m.cumulative[4]));
 $('profileElapsed').textContent=fmt(time);
 $('profileSplit').textContent=hasRun&&time>=first1000?'先頭の1000m通過 '+fmt(first1000):'先頭の1000m通過待ち';
 let pts=Array.from({length:251},(_,i)=>{let dist=i*10;return [52+dist/2500*860,135-heightAtDistance(dist)*19]});
 let x=52+d/2500*860,y=135-heightAtDistance(d)*19,ticks='';
 for(let z of [0,500,1000,1500,2000,2500]){let xx=52+z/2500*860;ticks+='<path d="M'+xx+' 15V135" stroke="'+(z===1000?'#91bcb9':'#29434e')+'" stroke-dasharray="'+(z===1000?'4 3':'none')+'"/><text x="'+xx+'" y="155" text-anchor="middle" class="maptext">'+z+'m</text>'}
 $('profile').innerHTML=ticks+'<path d="'+path(pts)+' L912 135 L52 135Z" fill="#28584e"/><path d="'+path(pts)+'" fill="none" stroke="#70e2cf" stroke-width="3"/><path d="M'+x+' 12V135" stroke="#ffe076" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#ffe076"/><text x="3" y="35" class="maptext">5.3m</text><text x="8" y="137" class="maptext">0m</text>';
}
function field(ds){
 let order=ds.map((d,i)=>i).sort((a,b)=>hasRun?(ds[b]-ds[a]||model[a].total-model[b].total):horses[a].num-horses[b].num),leader=ds[order[0]],winnerTime=Math.min(...model.map(m=>m.total));
 $('field').innerHTML=order.map(i=>{let h=horses[i],p=h.past[0],st=styles[i],rank=order.indexOf(i)+1,gap=ds[i]>=2500?'+'+Math.max(0,model[i].total-winnerTime).toFixed(1)+'秒':(leader-ds[i]).toFixed(1)+'m';return '<tr data-i="'+i+'" class="'+(i===selected?'chosen':'')+'"><td>'+h.frame+'</td><td>'+h.num+'</td><td>'+esc(h.name)+'</td><td>'+esc(h.jockey)+'</td><td>'+h.weight.toFixed(1)+'kg</td><td title="'+esc(h.ratingRace||'評価なし')+'">'+(h.rating??'—')+'</td><td title="仮設定">'+st.style+'</td><td title="仮設定">'+st.kick+'</td><td>'+(!hasRun||time===0?'発走前':rank+'位')+'</td><td>'+(!hasRun||time===0?'—':gap)+'</td><td>'+(hasRun?fmt(model[i].total):'—')+'</td></tr>'}).join('');
 $('field').querySelectorAll('tr').forEach(r=>r.onclick=()=>select(+r.dataset.i));
}
function details(){
 let h=horses[selected],s=settings[selected];
 $('horse').value=selected;
 for(let key of ['front','finish','lane']){$(key).value=s[key];$(key+'Val').textContent=key==='lane'?s[key].toFixed(1):s[key]}
 $('history').innerHTML=h.past.map(p=>'<tr><td>'+esc(p.date)+'</td><td><a href="'+esc(p.resultSource)+'" target="_blank" rel="noopener">'+esc(p.venue)+' '+esc(p.race)+'</a></td><td>'+p.distance+'m</td><td>'+esc(p.going)+'</td><td>'+p.place+'</td><td>'+esc(p.time)+'</td><td>'+p.corners.join('－')+'</td><td>'+p.last3f.toFixed(1)+'</td><td>'+p.raceLaps.map(v=>v.toFixed(1)).join('－')+'</td></tr>').join('');
 let sum=0;$('splits').innerHTML=model[selected].sec.map((s,j)=>{sum+=s;return '<tr><td>'+j*250+'〜'+(j+1)*250+'m</td><td>'+s.toFixed(1)+'</td><td>'+sum.toFixed(1)+'</td><td>'+laneAt(selected,(j+1)*250).toFixed(1)+'</td></tr>'}).join('');
}
function draw(){
 let ds=horses.map((h,i)=>progress(i,time));$('clock').textContent=fmt(time);$('remaining').textContent=Math.round(2500-ds[selected]).toLocaleString()+'m';
 $('time').max=Math.ceil(Math.max(...model.map(m=>m.total))*10);$('time').value=time*10;
 drawStartGate();drawMap(ds);drawPack(ds);profile(ds[selected]);field(ds);
 $('status').textContent=horses[selected].num+'番 '+horses[selected].name+' · '+Math.round(ds[selected])+'m通過 · 内から '+laneAt(selected,ds[selected]).toFixed(1);
}
function select(i){selected=i;details();draw()}
function pause(){playing=false;last=0;$('play').textContent='▶ 再生'}
let lastDraw=0;
function tick(ts){if(playing){if(last)time=Math.min(Math.max(...model.map(m=>m.total)),time+(ts-last)/1000*+$('speed').value);last=ts;if(ts-lastDraw>45){draw();lastDraw=ts}if(time>=Math.max(...model.map(m=>m.total))){pause();drawFinal();draw()}}requestAnimationFrame(tick)}
$('horse').innerHTML=horses.map((h,i)=>'<option value="'+i+'">'+h.num+'番 '+esc(h.name)+'</option>').join('');
$('horse').onchange=()=>select(+$('horse').value);
$('play').onclick=()=>{if(playing){pause();return}if(time>=Math.max(...model.map(m=>m.total)))time=0;hasRun=true;drawFinal();playing=true;last=0;$('play').textContent='Ⅱ 一時停止';draw()};
$('reset').onclick=()=>{pause();time=0;hasRun=false;selected=0;drawFinal();details();draw()};
$('showTrail').onchange=()=>draw();
$('showSparks').onchange=()=>draw();
window.addEventListener('resize',()=>draw());
$('time').oninput=()=>{time=+$('time').value/10;if(time>0)hasRun=true;drawFinal();draw()};
$('pace').onchange=()=>{hasRun=false;calculate();time=0;pause();details();draw()};
for(let key of ['front','finish','lane'])$(key).oninput=()=>{settings[selected][key]=+$(key).value;hasRun=false;calculate();time=0;pause();details();draw()};
$('restore').onclick=()=>{settings[selected]={...defaults[selected]};hasRun=false;calculate();time=0;pause();details();draw()};
$('export').onclick=()=>{let out={race:data.race,pace:$('pace').value,scenario:horses.map((h,i)=>({num:h.num,name:h.name,settings:settings[i],estimated250m:model[i].sec}))};let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));a.download='demo_scenario.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
function drawStartGate(){
 let [x,y,z]=routePoint(0),a=routePoint(0),b=routePoint(1);
 let dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;
 // The gate moves outward once the field has cleared it.
 let t=clamp((time-1)/2.5,0,1),ease=t*t*(3-2*t),shift=65*ease;
 let angle=Math.atan2(dy,dx)*180/Math.PI;
 let gate='<rect x="-5" y="-20" width="10" height="40" rx="1.5" fill="#344b55" stroke="#edf5f5" stroke-width="1.5"/>';
 for(let k=0;k<8;k++){
  let yy=-19+k*5;
  gate+='<rect x="-3.5" y="'+yy+'" width="7" height="4" fill="#91a9b1" stroke="#20353d" stroke-width=".6"/>';
 }
 let [gx,gy]=project(x,y,z);
 if($('isoStart'))$('isoStart').innerHTML=t>=1?'':'<circle cx="'+gx+'" cy="'+gy+'" r="6" fill="#ffe076" stroke="#102630"/><text x="'+(gx+9)+'" y="'+(gy-9)+'" class="maptext">発走</text>';
 $('startMark').innerHTML=t>=1?'':'<g opacity="'+(1-ease)+'" transform="translate('+(x+dy/n*shift)+' '+(y-dx/n*shift)+') rotate('+angle+')">'+gate+'</g>'+
 '<text x="'+(x+12)+'" y="'+(y-20)+'" class="maptext" opacity="'+(1-ease)+'">外回り · 発走</text>';
}
baseIso();calculate();details();draw();requestAnimationFrame(tick);
