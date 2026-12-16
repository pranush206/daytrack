let bookOpen=false, diaryDay, draft=null, query='', searching=false, failed=false
const bookKey='daytrack-notebook-v1'
const readBook=()=>JSON.parse(localStorage.getItem(bookKey)||'null')||{notes:[],diary:{},order:'recent'}
let book=readBook()
const glyphs={
 book:'M5 3h14v6M19 19v2H5V3M2 7h5M2 12h5M2 17h5M10 7h5M11 18l1-4 7-7 3 3-7 7Z',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 pin:'M14 3l7 7-3 1-4 4v4l-9-9h4l4-4Z M10 14l-7 7',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'
}
const glyph=n=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[n]+'"/></svg>'
const tool=(name,label,action,attrs='')=>'<button class="tool" aria-label="'+label+'" onclick="'+action+'" '+attrs+'>'+glyph(name)+'</button>'
function bookButton(){return '<button class="bookBtn" aria-label="Open notebook" onclick="openBook()">'+glyph('book')+'</button>'}
function openBook(){
 bookOpen=true;book=readBook();tab=0;query='';searching=false;draft=null
 diaryDay=date>today?today:date
 render();scrollTo(0,0)
}
function leaveBook(){
 if(failed&&!persist())return false
 draft=null;bookOpen=false;return true
}
function leaveEditor(){
 if(failed&&!persist())return
 if(draft){draft=null;drawBook()}else{leaveBook();tab=0;render()}
 scrollTo(0,0)
}
function persist(){
 try{localStorage.setItem(bookKey,JSON.stringify(book));failed=false}
 catch{failed=true}
 const msg=$('#saved')
 if(msg){msg.textContent=failed?'Unable to save. Free up browser storage.':'✓ Saved on this device';msg.style.color=failed?'#ff9aab':'var(--g)'}
 else if(failed)alert('Unable to save. Free up browser storage.')
 return !failed
}
function drawBook(){
 const head='<header class="bookHead">'+tool('back','Back','leaveEditor()')
 if(draft){
  main.innerHTML=head+'<h1>Note</h1>'+tool('pin','Pin note','pinNote()','id="pin" aria-pressed="'+draft.pinned+'"')+tool('trash','Delete note','eraseEntry()')+'<button class="purple tool" onclick="leaveEditor()">Done</button></header>'+
  '<section class="box writing"><input id="title" aria-label="Note title" placeholder="Title (optional)" maxlength="180" oninput="writeNote()"><textarea id="body" aria-label="Note text" placeholder="Write a note…" oninput="writeNote()"></textarea><small id="saved" role="status"></small></section>'
  $('#title').value=draft.title;$('#body').value=draft.body
  return
 }
 main.innerHTML=head+'<h1>Notebook</h1>'+tool('search','Search','toggleSearch()','aria-pressed="'+searching+'"')+'</header>'+
 '<input id="query" type="search" placeholder="Search '+(tab?'diary':'notes')+'" aria-label="Search text" oninput="query=this.value;showRecords()" '+(searching?'':'hidden')+'>'+
 '<div class="tabs">'+['Notepad','Diary'].map((n,i)=>'<button class="'+(i===tab?'selected':'')+'" onclick="switchBook('+i+')">'+n+'</button>').join('')+'</div>'+
 (tab?'<div id="journal"></div>':'<div class="bookTop"><span id="total"></span><select aria-label="Sort notes" onchange="book.order=this.value;persist();showRecords()"><option value="recent">Last edited</option><option value="old">Oldest first</option><option value="az">Title A–Z</option></select></div><button class="newNote" onclick="editNote()">＋ New note</button>')+
 '<section id="records"></section>'
 $('#query').value=query
 if(tab)showDiary();else $('main select').value=book.order
 showRecords()
}
function switchBook(i){if(failed&&!persist())return;tab=i;query='';searching=false;drawBook()}
function toggleSearch(){searching=!searching;query='';$('#query').hidden=!searching;$('#query').value='';$('.bookHead button:last-child').setAttribute('aria-pressed',searching);showRecords();if(searching)$('#query').focus()}
const fullDate=s=>fmt(s,{day:'numeric',month:'short',year:'numeric'})
function showRecords(){
 const match=s=>s.toLowerCase().includes(query.trim().toLowerCase())
 const records=$('#records')
 if(tab){
  const days=Object.keys(book.diary).filter(s=>s!==diaryDay&&match(s+' '+fullDate(s)+' '+book.diary[s])).sort().reverse()
  const current=query.trim()&&book.diary[diaryDay]&&match(diaryDay+' '+fullDate(diaryDay)+' '+book.diary[diaryDay])
  if(current)days.unshift(diaryDay)
  records.innerHTML='<h2>'+(query.trim()?'Search results':'Other entries')+'</h2>'+days.map(s=>'<button class="entry" data-day="'+s+'"><b>'+fullDate(s)+'</b><span>'+esc(book.diary[s].slice(0,100))+'</span></button>').join('')+(days.length?'':'<small>'+(query.trim()?'No matching entries':'No other entries yet')+'</small>')
  for(const el of records.children)if(el.dataset.day)el.onclick=()=>changeDay(el.dataset.day)
  return
 }
 const notes=book.notes.filter(n=>match(n.title+' '+n.body)).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(book.order==='az'?(a.title||a.body).localeCompare(b.title||b.body):book.order==='old'?a.created-b.created:b.updated-a.updated))
 $('#total').textContent=notes.length+(notes.length===1?' note':' notes')
 records.innerHTML=notes.map(n=>{
  const lines=n.body.trim().split('\n'),title=n.title.trim()||lines.shift()
  return '<button class="entry '+(n.pinned?'pinned':'')+'">'+(n.pinned?glyph('pin'):'')+'<b>'+esc(title)+'</b><span>'+esc(lines.join(' ').slice(0,120))+'</span><small>'+fullDate(iso(new Date(n.updated)))+'</small></button>'
 }).join('')||'<div class="empty">'+(query.trim()?'No matching notes':'No notes yet')+'</div>'
 notes.forEach((n,i)=>records.children[i].onclick=()=>editNote(n))
}
function editNote(n){
 draft=n||{id:Date.now(),created:Date.now(),title:'',body:'',pinned:false}
 drawBook();scrollTo(0,0);if(!n)$('#body').focus()
}
function writeNote(){
 draft.title=$('#title').value;draft.body=$('#body').value;draft.updated=Date.now()
 book.notes=book.notes.filter(n=>n.id!==draft.id)
 if(draft.title.trim()||draft.body.trim())book.notes.push(draft)
 persist()
}
function pinNote(){draft.pinned=!draft.pinned;$('#pin').setAttribute('aria-pressed',draft.pinned);writeNote()}
function changeDay(s){
 if(failed&&!persist())return
 if(s&&s<=today&&/^\d{4}-\d{2}-\d{2}$/.test(s))diaryDay=s
 showDiary();showRecords();scrollTo(0,0)
}
function showDiary(){
 $('#journal').innerHTML='<div class="flex dateRow">'+tool('back','Previous day','changeDay(shift(diaryDay,-1))')+'<input type="date" aria-label="Diary date" max="'+today+'" value="'+diaryDay+'" onchange="changeDay(this.value)">'+tool('next','Next day','changeDay(shift(diaryDay,1))',diaryDay>=today?'disabled':'')+'</div>'+
 '<section class="box writing"><div class="flex"><h3>'+(diaryDay===today?'Today’s entry':fullDate(diaryDay))+'</h3>'+tool('trash','Delete entry','eraseEntry()')+'</div><textarea id="body" aria-label="Diary entry" placeholder="Write about your day…" oninput="writeDiary()"></textarea><small id="saved" role="status"></small></section>'
 $('#body').value=book.diary[diaryDay]||''
}
function writeDiary(){
 const value=$('#body').value
 if(value.trim())book.diary[diaryDay]=value
 else delete book.diary[diaryDay]
 persist();if(query)showRecords()
}
function eraseEntry(){
 const name=draft?'note':'diary entry'
 modal.innerHTML='<h2>Delete this '+name+'?</h2><div class="flex"><button class="outline">Cancel</button><button class="primary destructive">Delete</button></div>'
 modal.querySelector('.outline').onclick=()=>modal.close()
 modal.querySelector('.destructive').onclick=()=>{
  const previous=JSON.stringify(book)
  if(draft)book.notes=book.notes.filter(n=>n.id!==draft.id)
  else delete book.diary[diaryDay]
  modal.close()
  if(!persist()){book=JSON.parse(previous);return}
  draft=null;drawBook()
 }
 modal.showModal()
}
