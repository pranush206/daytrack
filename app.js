const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),week='MTWTFSS',all='0123456',key='daytrack-v1'
const paths={Home:'M3 10L12 2l9 8v10q0 2-2 2h-5v-8h-4v8H5q-2 0-2-2Z',Tasks:'M2 5l2 2 4-4M11 6h11M2 12l2 2 4-4M11 13h11M3 20h3M11 20h11',Progress:'M4 21v-7h3v7zM11 21V8h3v13zM18 21V3h3v18z',plus:'M12 3v18M3 12h18',date:'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M8 15h2',down:'M5 9l7 7 7-7',fire:'M12 2c2 6-6 7-5 12-2-1-2-3-2-3-5 13 17 16 15 2-1-5-5-9-8-11Z',tick:'M5 12l5 5 9-10',Gym:'M2 12h20M5 6v12M8 4v16M16 4v16M19 6v12',LeetCode:'M6 7l-5 5 5 5M18 7l5 5-5 5M15 3L9 21',Reading:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',Aptitude:'M4 5h16v12H4zM2 20h20'}
function icon(n,w=24){return '<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="'+(n=='fire'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+(Object.hasOwn(paths,n)?paths[n]:paths.Tasks)+'"/></svg>'}
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,0),String(d.getDate()).padStart(2,0)].join('-'),dt=s=>new Date(s+'T12:00:00'),shift=(s,n)=>{let d=dt(s);d.setDate(d.getDate()+n);return iso(d)},day=s=>(dt(s).getDay()+6)%7,fmt=(s,opt={weekday:'short',day:'numeric',month:'short'})=>dt(s).toLocaleDateString('en-GB',opt)
let today=iso(new Date()),date=today,page=0,tab=0,period=7
let db=JSON.parse(localStorage.getItem(key)||'null')||{tasks:[],logs:{},goals:[],cleanStart:true}
// Migrate only untouched starter records. Never remove a logged or edited task.
if(!db.cleanStart){
 const specs=[['Gym',1,'',all,'06:00',0],['Aptitude',20,'questions',all,'',0],['LeetCode',5,'problems',all,'',1],['Reading',10,'pages','56','',0],['Update resume',1,'','','',0],['Submit report',1,'','','',0]]
 const starter=t=>{
  const a=specs[t.id-1]
  return a&&!t.end&&!('freq' in t)&&a.every((v,i)=>v===[t.name,t.target,t.unit,t.days,t.time,t.goal][i])
 }
 const sample=g=>g.base===0&&((g.id===1&&g.name==='LeetCode'&&g.target===300&&g.unit==='problems')||(g.id===2&&g.name==='Reading'&&g.target===10&&g.unit==='books'))
 db.tasks=db.tasks.filter(t=>!starter(t)||Object.values(db.logs).some(l=>Object.hasOwn(l,t.id))||db.goals.some(g=>g.id===t.goal&&!sample(g)))
 db.goals=db.goals.filter(g=>!sample(g)||db.tasks.some(t=>t.goal===g.id&&!t.end))
 db.cleanStart=true
}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{alert('Storage unavailable. Changes will only last until you reload.')}render()}
const list=s=>db.tasks.filter(t=>t.start<=s&&(!t.end||s<t.end)&&(t.days?t.days.includes(day(s)):s==t.start)),val=(t,s=date)=>db.logs[s]?.[t.id]||0
function stats(s){let a=list(s),n=a.filter(t=>val(t,s)>=t.target).length;return {n,total:a.length,p:a.length?Math.round(n*100/a.length):0}}
function streak(){let n=0,s=today;if(stats(s).p<100)s=shift(s,-1);while(stats(s).p==100){n++;s=shift(s,-1)}return n}
const add='<button class="plus" aria-label="Add task" onclick="edit()">'+icon('plus',28)+'</button>',blank=s=>'<div class="box blank">'+s+'</div>',tabs=(a,b)=>'<div class="tabs">'+[a,b].map((x,i)=>'<button class="'+(tab==i?'selected':'')+'" onclick="tab='+i+';render()">'+x+'</button>').join('')+'</div>'
function go(i){if(!leaveBook())return;page=i;tab=0;date=today;window.scrollTo(0,0);render()}
function render(){
$('nav').innerHTML=['Home','Tasks','Progress'].map((n,i)=>'<button class="'+(i==page?'active':'')+'" onclick="go('+i+')"><span>'+icon(n,27)+'</span>'+n+'</button>').join('')
if(bookOpen)return drawBook()
main.innerHTML='<header><h1>'+[date==today?'Today':fmt(date,{day:'numeric',month:'long'}),'Tasks','Progress'][page]+'</h1>'+(page==2?'':page==0?bookButton()+add:add)+'</header>'+[home,tasks,progress][page]()}
function home(){let {n,total,p}=stats(date)
return '<button class="flex date" onclick="calendar(date)">'+icon('date')+fmt(date)+icon('down')+'</button>'+(date!=today?'<button class="purple" style="margin-top:10px" onclick="go(0)">Back to today</button>':'')+'<div class="card"><div class="ring" style="--pc:'+p+'%"><b>'+p+'%</b></div><div class="divider"></div><div><h2 style="margin:0 0 8px">'+n+' of '+total+' done</h2><div class="flex start muted"><span class="purple">'+icon('fire',20)+'</span>'+streak()+' day streak</div></div></div>'+[true,false].map(r=>{
let a=list(date).filter(t=>!!t.days==r)
return '<h2>'+(r?'Daily routine':'One-time tasks')+'<span>'+a.filter(t=>val(t)>=t.target).length+'/'+a.length+'</span></h2><div class="box">'+(a.map(t=>{
let v=val(t),done=v>=t.target
return '<div class="row"><button class="wide" onclick="'+(date>today?'edit('+t.id+')':t.target==1?'log('+t.id+','+(done?0:1)+')':'count('+t.id+')')+'"><span class="check '+(done?'done':'')+'">'+(done?icon('tick',20):'')+'</span>'+esc(t.name)+'</button>'+(t.target>1?'<button class="counter" onclick="'+(date>today?'edit':'count')+'('+t.id+')">'+v+'/'+t.target+'</button>':'')+(t.end?'':'<button class="more" aria-label="Manage '+esc(t.name)+'" onclick="edit('+t.id+')">•••</button>')+'</div>'}).join('')||'<button class="blank" onclick="edit(0,'+r+')">+ Add '+(r?'routine':'task')+'</button>')+'</div>'}).join('')}
function tasks(){let a=db.tasks.filter(t=>!t.end&&!!t.days==!tab).sort((a,b)=>a.start.localeCompare(b.start))
return tabs('Routine','One-time')+'<h2>'+(tab?'One-time tasks':'My routines')+'</h2>'+a.map(t=>'<button class="item" onclick="edit('+t.id+')"><span class="icon">'+icon(t.name,28)+'</span><span class="wide"><h3>'+esc(t.name)+'</h3><small>'+[t.days==all?'Every day':t.days=='56'?'Weekends':t.days?[...t.days].map(i=>['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]).join(', '):t.start==today?'Today':fmt(t.start),t.target>1?t.target+' '+esc(t.unit):'',t.time].filter(Boolean).join(' · ')+'</small></span>•••</button>').join('')+'<button class="outline" onclick="edit()">＋ Add '+(tab?'task':'routine')+'</button>'}
const bar=p=>'<div class="bar"><i style="width:'+Math.min(p,100)+'%"></i></div>'
function linked(id){return db.tasks.filter(t=>t.goal==id).reduce((n,t)=>n+Object.values(db.logs).reduce((m,l)=>m+(l[t.id]||0),0),0)}
function progress(){
let dates=Array.from({length:period},(_,i)=>shift(today,i-period+1)),a=dates.map(stats),sum=k=>a.reduce((n,s)=>n+s[k],0),p=Math.round(100*sum('n')/(sum('total')||1))
return tabs('Analytics','Goals')+(tab?'':'<section class="box panel"><div class="flex"><button onclick="period=period==7?30:7;render()">Last '+period+' days '+icon('down',18)+'</button><h1 class="purple">'+p+'%</h1></div><div class="chart">'+a.map((s,i)=>'<button title="'+fmt(dates[i])+' · '+s.p+'%" onclick="showDay(\''+dates[i]+'\')"><i style="height:'+(3+s.p*1.2)+'px;opacity:'+(s.p?1:.25)+'"></i>'+(period==7?week[day(dates[i])]:'')+'</button>').join('')+'</div><small>'+sum('n')+' of '+sum('total')+' tasks completed</small></section>')+'<h2>'+(tab?'My goals':'Active goals')+'<button class="small purple" onclick="'+(tab?'goal()':'tab=1;render()')+'">'+(tab?'+ New goal':'View all')+'</button></h2>'+db.goals.map(g=>{
let n=g.base+linked(g.id);if(!tab&&n>=g.target)return ''
return '<button class="panel box" onclick="goal('+g.id+')"><div class="flex"><b class="wide">'+esc(g.name)+'</b><span>'+n+' / '+g.target+' '+esc(g.unit)+'</span></div>'+bar(100*n/g.target)+'</button>'}).join('')+(!db.goals.length?blank('Add a goal to track your progress.'):'')+(!tab?'<h2>Consistency</h2>'+heat():'')}
function heat(){return '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px">'+Array.from({length:35},(_,i)=>{let s=shift(today,i-34),p=stats(s).p;return '<button aria-label="'+fmt(s)+' '+p+'%" onclick="showDay(\''+s+'\')" style="height:33px;border-radius:6px;background:rgba(211,154,255,'+(.08+p*.009)+');color:'+(p>55?'black':'white')+'">'+dt(s).getDate()+'</button>'}).join('')+'</div><small>Last 35 days · Brighter days show more completed tasks.</small>'}
function sheet(title,body,submit,label='Save'){
modal.innerHTML='<header><h2>'+title+'</h2><button aria-label="Close" onclick="modal.close()" style="font-size:26px">×</button></header><form>'+body+(submit?'<button class="primary">'+label+'</button>':'')+'</form>'
$('form').onsubmit=e=>{e.preventDefault();if(submit&&submit(Object.fromEntries(new FormData(e.target)))!==false){modal.close();save()}}
if(!modal.open)modal.showModal()}
function field(label,k,v='',type='text',attr=''){return '<label>'+label+'<input name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+attr+'></label>'}
function showDay(s){modal.close();page=0;date=s;render();scrollTo(0,0)}
function calendar(s){let d=dt(s);d.setDate(1);let start=iso(d);d.setMonth(d.getMonth()+1);let next=iso(d)
sheet('Calendar','<div class="flex"><button type="button" onclick="calendar(\''+shift(start,-1)+'\')">Prev</button><b>'+fmt(start,{month:'long',year:'numeric'})+'</b><button type="button" onclick="calendar(\''+next+'\')">Next</button></div><div class="grid">'+[...week].map(x=>'<span>'+x+'</span>').join('')+'<span></span>'.repeat(day(start))+Array.from({length:dt(shift(next,-1)).getDate()},(_,i)=>{let k=shift(start,i),a=stats(k);return '<button type="button" onclick="showDay(\''+k+'\')" class="'+(k==date?'chosen':'')+'" style="border-bottom:3px solid '+(k>today||!a.total?'transparent':a.p==100?'#98f3a6':a.p>=50?'#ffc468':'#fe878f')+'">'+(i+1)+'</button>'}).join('')+'</div><small>Green 100% · Orange 50–99% · Red below 50%</small><button type="button" class="outline" onclick="showDay(today)">Today</button>')}
const find=id=>db.tasks.find(t=>t.id==id)
function log(id,n){db.logs[date]??={};db.logs[date][id]=n;save()}
function count(id){let t=find(id)
sheet(esc(t.name),field('Completed out of '+t.target+' '+esc(t.unit),'amount',val(t),'number','required min=0 max='+t.target)+'<div class="flex"><button type="button" class="outline" onclick="this.form.amount.stepDown()">−1</button><button type="button" class="outline" onclick="this.form.amount.stepUp()">+1</button><button type="button" class="outline" onclick="this.form.amount.value='+t.target+'">All done</button></div>',o=>log(id,+o.amount))}
const remove=(fn)=>'<button type="button" class="danger" onclick="'+fn+'">Delete</button>'
function edit(id=0,r=page==1&&!tab){let t=find(id)||{name:'',target:1,start:date,days:r?all:''},days=t.days||all
let start=t.days&&t.start<today&&id?today:t.start
sheet(id?'Edit task':'Add task',field('Task name','name',t.name,'text','required maxlength=70 pattern=".*\\S.*"')+'<label>Repeat<select name="freq"><option value="once">One-time</option><option value="daily" '+(t.days==all?'selected':'')+'>Daily</option><option value="custom" '+(t.days&&t.days!=all?'selected':'')+'>Custom days</option></select></label><div class="days">'+[...week].map((w,i)=>'<button type="button" class="'+(days.includes(i)?'chosen':'')+'" onclick="this.classList.toggle(\'chosen\')">'+w+'</button>').join('')+'</div>'+field('Date or first day','start',start,'date','required')+'<div class="flex"><div class="wide">'+field('Target','target',t.target,'number','required min=1 max=999999')+'</div><div class="wide">'+field('Unit (optional)','unit',t.unit,'text','maxlength=24 ')+'</div></div>'+field('Time (optional)','time',t.time,'time')+'<label>Contribute to goal<select name="goal"><option value="0">None</option>'+db.goals.map(g=>'<option value="'+g.id+'" '+(t.goal==g.id?'selected':'')+'>'+esc(g.name)+' · '+esc(g.unit)+'</option>').join('')+'</select></label>'+(id&&t.days?'<small>Changes apply from today onward. Previous days stay saved.</small>':''),o=>{
let days=o.freq=='daily'?all:o.freq=='once'?'':[...document.querySelectorAll('.days button')].map((b,i)=>b.classList.contains('chosen')?i:'').join('')
if(o.freq=='custom'&&!days){alert('Select at least one day');return false}
let item={...o,name:o.name.trim(),days,target:+o.target,goal:+o.goal,id:id||Date.now()}
if(id&&t.days&&t.start<today){item.start=item.start<today?today:item.start;t.end=today;item.id=Date.now();db.tasks.push(item)}else if(id)Object.assign(t,item);else db.tasks.push(item)
if(id)for(let s in db.logs){if(t.end&&s<today)continue;let l=db.logs[s];if(l[id]!=null){let n=l[id];delete l[id];if(list(s).some(x=>x.id==item.id))l[item.id]=Math.min(n,item.target)}}
if(page==1)tab=days?0:1;else date=item.start
})
modal.scrollTop=0
if(id){
 const close=modal.querySelector('header button')
 const trash=document.createElement('button')
 trash.textContent='Delete'
 trash.className='trash'
 trash.onclick=()=>askDelete(id)
 close.before(trash)
}
let f=$('form');f.freq.onchange=()=>$('.days').hidden=f.freq.value!='custom';f.freq.onchange()}
function askDelete(id){
 const t=find(id), form=modal.querySelector('form'), header=modal.querySelector('header')
 const panel=document.createElement('section')
 panel.className='wrap'
 panel.innerHTML='<h2>Delete '+esc(t.name)+'?</h2><p class="muted">'+(t.days?'This removes the routine from today onward. Earlier days stay saved.':'This removes the task and its progress.')+'</p><div class="flex"><button class="outline">Cancel</button><button class="primary destructive">Delete '+(t.days?'routine':'task')+'</button></div>'
 header.hidden=form.hidden=true
 modal.append(panel)
 const [cancel,confirmButton]=panel.querySelectorAll('button')
 cancel.onclick=()=>{panel.remove();header.hidden=form.hidden=false;header.querySelector('.trash').focus()}
 confirmButton.onclick=()=>del(id)
 cancel.focus()
}
function del(id){let t=find(id);if(!t||t.end)return
if(t.days)t.end=today;else db.tasks=db.tasks.filter(x=>x!=t)
for(let s in db.logs)if(!t.days||s>=today)delete db.logs[s][id];modal.close();save()}
function goal(id=0){let g=db.goals.find(x=>x.id==id)||{target:100,base:0}
sheet(id?'Edit goal':'New goal',field('Goal name','name',g.name,'text','required maxlength=60 pattern=".*\\S.*"')+field('Target','target',g.target,'number','required min=1')+field('Unit','unit',g.unit,'text','maxlength=24')+field('Progress added manually','base',g.base,'number','required min=0')+'<small>Linked tasks add '+(id?linked(id):0)+' automatically. Link tasks in the Tasks tab.</small>'+(id?remove('deleteGoal('+id+')'):''),o=>{Object.assign(g,o,{id:id||Date.now(),base:+o.base,target:+o.target});if(!id)db.goals.push(g)})}
function deleteGoal(id){if(confirm('Delete this goal? Linked tasks will stay.')){db.goals=db.goals.filter(x=>x.id!=id);db.tasks.forEach(t=>{if(t.goal==id)t.goal=0});modal.close();save()}}
function refresh(){let now=iso(new Date());if(now!=today&&!modal.open&&!bookOpen){if(date==today)date=now;today=now;render()}}
setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh)
window.onstorage=e=>{if(e.key==key&&e.newValue){db=JSON.parse(e.newValue);if(!bookOpen)render()}}
save()
