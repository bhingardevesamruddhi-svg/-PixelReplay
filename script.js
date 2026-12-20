'use strict';
const $=id=>document.getElementById(id), board=$('board');
const palette=['#26213d','#61557e','#998bbe','#c9bbfb','#eae6ff','#ffffff','#e63967','#ff7890','#ffac62','#ffda67','#9ce279','#28b489','#254991','#367bdf','#66dcea','#6545de','#aa6de7','#ef93d8'];
let n=32,cells=[],pixels=[],historyList=[],cursor=0,tool=0,ink=palette[0],pointer=null,last=null,focus=0;
let changes=new Map(),playing=false,paused=false,at=0,timer;
function setup(size){
 n=size;$('size').value=n;cursor=focus=0;historyList=[];pixels=Array(n*n).fill('');
 cells=pixels.map((_,i)=>{const cell=document.createElement('i');cell.className='pixel';cell.dataset.index=i;return cell});
 board.style.setProperty('--n',n);board.replaceChildren(...cells);cells[0].classList.add('focus');sync();
}
function sync(){
 const locked=playing||pointer!==null;
 for(const el of document.querySelectorAll('button,input,select'))el.disabled=locked;
 $('undo').disabled=locked||!cursor;$('redo').disabled=locked||cursor===historyList.length;
 $('play').disabled=pointer!==null||!cursor;$('speed').disabled=false;$('stop').disabled=false;$('stop').hidden=!playing;
 $('play').textContent=playing?(paused?'▶ Resume':'Ⅱ Pause'):'▶ Replay';
 $('status').textContent=playing?(paused?'Paused':'Replaying'):(n+' × '+n+' · '+(pointer===null?'Ready':'Drawing'));
 $('progress').textContent=(playing?at:cursor)+' / '+historyList.length+' strokes';
 const bar=document.querySelector('progress');bar.max=Math.max(1,historyList.length);bar.value=playing?at:cursor;
}
function set(i,c){pixels[i]=c;cells[i].style.backgroundColor=c}
function paint(i,c){
 if(pixels[i]===c)return;
 if(!changes.has(i))changes.set(i,{i,before:pixels[i],after:c});
 changes.get(i).after=c;set(i,c);
}
function commit(){
 const stroke=[...changes.values()].filter(d=>d.before!==d.after);changes.clear();
 if(stroke.length){historyList.length=cursor;historyList.push(stroke);cursor++}
 last=pointer=null;sync();
}
function apply(stroke,key){for(const d of stroke)set(d.i,d[key])}
$('undo').onclick=()=>{apply(historyList[--cursor],'before');sync()};
$('redo').onclick=()=>{apply(historyList[cursor++],'after');sync()};
$('clear').onclick=()=>{pixels.forEach((_,i)=>paint(i,''));commit()};
function choose(t){tool=t;[...$('tools').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===t))}
[...$('tools').children].forEach((el,i)=>el.onclick=()=>choose(i));
function color(c){
 ink=c;$('hex').textContent=c.toUpperCase();$('color').value=c;
 [...$('palette').children].forEach((el,i)=>el.setAttribute('aria-pressed',palette[i]===c));
 if(tool===1||tool===3)choose(0);
}
for(const c of palette){
 const el=document.createElement('button');el.style.background=c;el.title=c;el.setAttribute('aria-label',c);el.onclick=()=>color(c);$('palette').append(el);
}
$('color').oninput=e=>color(e.target.value);
$('grid').onclick=()=>{$('grid').setAttribute('aria-pressed',board.classList.toggle('lines'))};
function fill(start){
 const old=pixels[start],stack=[start];if(old===ink)return;
 while(stack.length){
  const i=stack.pop();if(pixels[i]!==old)continue;
  paint(i,ink);
  if(i%n)stack.push(i-1);if(i%n<n-1)stack.push(i+1);
  if(i>=n)stack.push(i-n);if(i+n<n*n)stack.push(i+n);
 }
}
function draw(i){
 if(tool===2){fill(i);return}
 if(tool===3){color(pixels[i]||'#ffffff');return}
 const a=last??i,x=a%n,y=Math.floor(a/n),dx=i%n-x,dy=Math.floor(i/n)-y;
 const steps=Math.max(1,Math.abs(dx),Math.abs(dy));
 for(let j=0;j<=steps;j++)paint(Math.round(y+dy*j/steps)*n+Math.round(x+dx*j/steps),tool===1?'':ink);
 last=i;
}
function index(e){
 const r=board.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*n/r.width),y=Math.floor((e.clientY-r.top)*n/r.height);
 if(x<0||x>=n||y<0||y>=n)return null;
 $('pos').textContent='X '+x+'  Y '+y;return y*n+x;
}
board.onpointerdown=e=>{
 if(playing||pointer!==null||e.button!==0)return;
 const i=index(e);if(i===null)return;
 pointer=e.pointerId;board.setPointerCapture(pointer);sync();
 const single=tool>=2;draw(i);if(single)commit();
};
board.onpointermove=e=>{
 const i=index(e);if(pointer!==e.pointerId)return;
 if(i===null)last=null;else draw(i);
};
board.onpointerup=e=>{if(pointer===e.pointerId){const i=index(e);if(i!==null)draw(i);commit()}};
board.onpointercancel=board.onlostpointercapture=e=>{if(pointer===e.pointerId)commit()};
window.onblur=()=>{if(pointer!==null)commit()};
window.onkeydown=e=>{
 if(playing||pointer!==null)return;
 const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&['z','y'].includes(k)){e.preventDefault();$(k==='y'||e.shiftKey?'redo':'undo').click();return}
 if(e.target!==board)return;
 if(k===' '){e.preventDefault();draw(focus);commit();return}
 const delta={arrowleft:-1,arrowright:1,arrowup:-n,arrowdown:n}[k];
 if(delta){e.preventDefault();cells[focus].classList.remove('focus');focus=Math.min(n*n-1,Math.max(0,focus+delta));cells[focus].classList.add('focus')}
};
function restore(){
 clearTimeout(timer);playing=paused=false;pixels.forEach((c,i)=>cells[i].style.backgroundColor=c);sync();
}
function replayStep(){
 if(at===cursor){restore();return}
 for(const d of historyList[at++])cells[d.i].style.backgroundColor=d.after;
 sync();timer=setTimeout(replayStep,240/parseFloat($('speed').value));
}
$('play').onclick=()=>{
 if(playing){paused=!paused;clearTimeout(timer);if(!paused)replayStep();sync();return}
 playing=true;at=0;cells.forEach(el=>el.style.backgroundColor='');sync();timer=setTimeout(replayStep,180);
};
$('stop').onclick=restore;
function fresh(size){
 if(historyList.length&&!confirm('Replace this drawing and its undo history?')){$('size').value=n;return false}
 setup(size);return true;
}
$('size').onchange=e=>fresh(Number(e.target.value));
$('save').onclick=()=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d'),s=1024/n;
 pixels.forEach((c,i)=>{if(c){ctx.fillStyle=c;ctx.fillRect(i%n*s,Math.floor(i/n)*s,s,s)}});
 const link=document.createElement('a');link.download='pixelreplay.png';link.href=canvas.toDataURL();link.click();
};
$('demo').onclick=()=>{
 if(!fresh(32))return;
 const layer=(c,fn)=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(fn(x,y))paint(y*n+x,palette[c]);commit()};
 layer(0,()=>true);
 for(const [y,c] of [[4,15],[8,16],[11,17],[15,7],[18,8],[21,9]])layer(c,(_,j)=>j>=y);
 for(const [a,b] of [[2,4],[7,2],[24,6],[28,3],[10,6],[19,2]])layer(4,(x,y)=>Math.abs(x-a)+Math.abs(y-b)<(a===2||a===28?2:1));
 layer(9,(x,y)=>(x-16)**2+(y-15)**2<42);
 layer(5,(x,y)=>(x-16)**2+(y-15)**2<35&&y<16);
 layer(15,(x,y)=>y>=Math.min(12+Math.abs(x-4),11+Math.abs(x-27),19+Math.abs(x-14)));
 layer(12,(x,y)=>y>=Math.min(17+Math.abs(x-8),16+Math.abs(x-23)));
 layer(13,(x,y)=>y>=21);
 for(let k=21;k<32;k+=2)layer(14,(x,y)=>y===k&&(x*7+y)%11<5);
 layer(9,(x,y)=>y>=21&&y%2&&Math.abs(x-16)<(32-y)/2);
 layer(0,(x,y)=>y>=Math.min(24+Math.floor(x/2),23+Math.floor((31-x)/2)));
 for(const [a,b] of [[2,16],[6,21],[26,20],[29,14]])layer(0,(x,y)=>y>=b&&y<=27&&(x===a||Math.abs(x-a)<=Math.floor((y-b)%4*.8)));
};
setup(32);board.classList.add('lines');color(ink);
