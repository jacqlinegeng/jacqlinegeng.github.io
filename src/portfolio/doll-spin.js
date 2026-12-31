// The doll is a ring of 72 pictures per outfit. She never moves; dragging only changes which picture shows.
// frameUrl(outfit, k) returns the address of picture k. Picture 0 is the front, and she turns to the viewer's left first.
export function startDoll({canvas:cv,stage:st,hint,frameUrl,first='off-duty',others=['boardroom','gala'],onPoke}){
const FRAMES=72,FW=560,FH=900,BODY=840,FEET=880,g=cv.getContext('2d'),stop=new AbortController(),on=(e,t,f)=>e.addEventListener(t,f,{signal:stop.signal});
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,step=innerWidth<=900?2:1,sets={};
let cur=first,W=0,H=0,scale=1,ang=0,vel=0,drag=null,tw=null,aim=null,wig=0,raf=0,last='',said='',dead=false,want=0;
function size(){const d=Math.min(2,devicePixelRatio),small=innerWidth<=900;W=st.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);g.imageSmoothingQuality='high';scale=(small?H*.88:Math.min(H*.74,400))/BODY;cv.foot=H-(small?16:58);last=''}
const ro=new ResizeObserver(size);ro.observe(st);size();
const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>i.decode().then(()=>ok(i),()=>ok(i));i.onerror=()=>no(new Error('missing '+u));i.src=u});
// the front picture shows first, the rest follow
const load=n=>sets[n]??=(()=>{const s={im:[]};s.front=pic(frameUrl(n,0)).then(i=>{s.im[0]=i});s.all=s.front.then(()=>Promise.all(Array.from({length:FRAMES/step-1},(_,k)=>pic(frameUrl(n,(k+1)*step)).then(i=>{s.im[k+1]=i})))).then(()=>{s.ready=true});return s})();
const norm=a=>((a+180)%360+360)%360-180;
function draw(a){const n=FRAMES/step,s=sets[cur];let k=((Math.round(-a/360*n)%n)+n)%n;if(!s)return;if(!s.im[k])k=0;const key=cur+k+'/'+W+'x'+H;if(key===last||!s.im[k])return;last=key;g.clearRect(0,0,W,H);g.drawImage(s.im[k],W/2-FW*scale/2,cv.foot-FEET*scale,FW*scale,FH*scale)}
// changing outfit is one full twirl, swapped while her back is turned
async function wear(n){const id=++want;await load(n).all;if(dead||id!==want||n===cur&&!tw)return;if(still){cur=n;return}aim=null;vel=0;tw={n,t:performance.now(),a:ang,done:false}}
const hit=e=>{const b=cv.getBoundingClientRect();return Math.abs(e.clientX-b.left-b.width/2)<BODY*scale*.24};
const poke=()=>{if(!still&&!drag&&!tw)wig=1},turnTo=a=>{vel=0;if(still)ang=a;else aim=a};
on(cv,'pointerdown',e=>{if(!hit(e)||tw)return;drag={x:e.clientX,a:ang,far:0,lx:e.clientX,lt:e.timeStamp};vel=0;aim=null;cv.setPointerCapture(e.pointerId)});
on(cv,'pointermove',e=>{if(!drag){cv.style.cursor=hit(e)?'grab':'';return}cv.style.cursor='grabbing';const dx=e.clientX-drag.x,dt=Math.max(1,e.timeStamp-drag.lt);drag.far=Math.max(drag.far,Math.abs(dx));if(drag.far<4)return;ang=drag.a+dx*.6;vel=vel*.6+(e.clientX-drag.lx)*.6/dt*400;drag.lx=e.clientX;drag.lt=e.timeStamp});
const up=e=>{if(!drag)return;const d=drag;drag=null;cv.style.cursor='';if(d.far<4){poke();onPoke&&onPoke();return}if(still||e.timeStamp-d.lt>90)vel=0;vel=Math.max(-900,Math.min(900,vel))};on(cv,'pointerup',up);on(cv,'pointercancel',up);
on(cv,'keydown',e=>{const k={ArrowLeft:-30,ArrowRight:30}[e.key];if(k){e.preventDefault();turnTo((aim??ang)+k)}else if(e.key==='Home'){e.preventDefault();turnTo(ang-norm(ang))}});
on(hint,'click',()=>turnTo(ang-norm(ang)));
let pt=performance.now();function tick(n){const dt=Math.min(.033,(n-pt)/1000);pt=n;let a=ang;
if(tw){const k=Math.min(1,(n-tw.t)/950),e=k<.5?4*k*k*k:1-Math.pow(2-2*k,3)/2;a=tw.a+360*e;if(!tw.done&&(Math.abs(norm(a))>150||k>.6)){tw.done=true;cur=tw.n}if(k>=1){tw=null;a=ang}}
else if(!drag){if(aim!=null){ang+=(aim-ang)*Math.min(1,dt*9);if(Math.abs(aim-ang)<.1){ang=aim;aim=null}}else if(Math.abs(vel)>4){ang+=vel*dt;vel*=Math.exp(-dt*3.2)}else vel=0;a=ang}
wig=Math.max(0,wig-dt*1.6);if(wig)a+=Math.sin((1-wig)*Math.PI*4)*wig*9;draw(a);
const deg=Math.round(norm(ang)),w=Math.abs(deg)<25?'drag to turn me':'face front';if(w!==said){said=w;hint.textContent=w;hint.disabled=w!=='face front'}cv.setAttribute('aria-valuenow',deg);raf=requestAnimationFrame(tick)}
raf=requestAnimationFrame(tick);
const ready=load(first).all.then(async()=>{for(const n of others)if(!dead)await load(n).all});
return{wear,poke,ready,first:sets[first].front,destroy(){dead=true;cancelAnimationFrame(raf);ro.disconnect();stop.abort();for(const k in sets)delete sets[k]}}}
