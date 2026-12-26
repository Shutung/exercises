{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CATS=['Health and beauty','Fridge','Food','Other'];
const CZ={Fridge:['冰箱','FRIDGE'],Food:['食品','FOOD'],'Health and beauty':['美容保養','BEAUTY'],Other:['其他','OTHER']};
const SZ={'Facial cleanser':'洗臉','Facial lotion':'臉部乳液','Facial essence':'精華水',Serum:'精華液','Face cream':'面霜','Eye and lip care':'眼唇保養','Hand care':'護手','Soap':'身體香皂','Hair care':'護髮','Oral care':'口腔清潔','Acne and scar care':'痘疤護理',Sunscreen:'防曬',Makeup:'彩妝','Body care':'身體保養'};
const cz=c=>CZ[c]?.[0]||c,sz=v=>SZ[v]||v;
const HINT=[/perfume|cream|serum|razor|shaver|hair ?dryer|toothbrush|makeup|lipstick|香水|乳液|刮鬍|吹風機|牙刷|化妝|口紅/i,/milk|yogh?urt|cheese|butter|\begg|juice|vegetable|frozen|牛奶|鮮奶|優格|起司|乳酪|雞蛋|果汁|蔬菜|水果|冷凍|冷藏|豆腐|火鍋料/i,/snack|cookie|biscuit|chocolate|candy|noodle|\brice\b|cereal|canned|tea ?bag|coffee|餅乾|零食|巧克力|糖果|泡麵|麵條|白米|麥片|罐頭|茶包|茶葉|咖啡|堅果|醬油/i];
const SUBS={Fridge:['蔬菜水果','肉類海鮮','乳製品和蛋','飲料','醬料','冷凍食品'],Food:['零食','麵和泡麵','米和乾貨','罐頭','調味料','沖泡飲品'],'Health and beauty':['Facial cleanser','Facial lotion','Serum','Face cream','Eye and lip care','Hand care','Soap','Hair care','Oral care','Acne and scar care','Sunscreen','Makeup','Body care']};
const getSub=e=>($(e).value==='+'?$(e+'n').value.trim():$(e).value);
const fillSubs=(e,c,keep)=>{
  const typing=keep===undefined&&$(e).value==='+',v=keep===undefined?$(e).value:keep||'';
  const l=[...new Set([...items.filter(x=>x.cat===c&&x.sub).map(x=>x.sub),...(SUBS[c]||[]),...(keep?[keep]:[])])].sort((a,b)=>a.localeCompare(b));
  $(e).innerHTML='<option value="">未分類</option>'+l.map(o=>`<option value="${esc(o)}">${esc(sz(o))}</option>`).join('')+'<option value="+">新增子分類…</option>';
  $(e).value=typing?'+':l.includes(v)?v:'';$(e+'n').hidden=$(e).value!=='+';if(!typing)$(e+'n').value='';
};
for(const e of['qs','es'])$(e).onchange=()=>{const n=$(e+'n');n.hidden=$(e).value!=='+';if(!n.hidden)n.focus();else n.value=''};
const guess=n=>CATS[HINT.findIndex(r=>r.test(n))]||'Other';
const CUR=['TWD','USD','EUR','GBP','JPY','CNY','HKD','KRW','SGD','AUD','CAD','NOK'];
let load=null,items=[],cat='',sub='',due=false,lim=60,cur='TWD',db=null,assets=null,ready=false,catSet=false,editing=null,qPic=null,ePic=null,busy=0,undo=null,tmr=0;
const left=x=>x.qty==null||isNaN(x.qty)?1:Math.max(0,+x.qty),sum=a=>a.reduce((n,x)=>n+left(x),0);
const price=s=>{s=s.normalize('NFKC').replace(/[,\s$]|NT/gi,'');if(!s)return null;const n=Number(s);return n>=0&&isFinite(n)?n:NaN};
const src=id=>store.photos.url(id);
const note=(t,i='note')=>{$(i).textContent=t||'';$(i).hidden=!t};
const why=e=>e?.name==='QuotaExceededError'?'儲存空間滿了，請先刪除一些物品。':'沒有存成功，請再試一次。';
function say(t,fn,done){clearTimeout(tmr);if(undo?.done)undo.done();undo={fn,done};$('msg').hidden=false;$('msg').firstElementChild.textContent=t;$('msg').lastElementChild.hidden=!fn;tmr=setTimeout(()=>{$('msg').hidden=true;undo?.done?.();undo=null},6000)}
$('msg').lastElementChild.onclick=async()=>{const f=undo?.fn;undo=null;clearTimeout(tmr);$('msg').hidden=true;try{await f?.()}catch(e){say(why(e))}};

$('qc').innerHTML=$('ec').innerHTML=CATS.map(c=>`<option value="${c}">${cz(c)}</option>`).join('');$('qc').value='Other';
$('cur').innerHTML=CUR.map(c=>`<option>${c}</option>`).join('');
$('tabs').innerHTML=[['','總覽','OVERVIEW'],...CATS.map(c=>[c,...CZ[c]])].map(c=>`<button type="button" data-c="${c[0]}">${c[1]}<small>${c[2]}</small></button>`).join('');

const days=e=>Math.round((new Date(e+'T00:00')-new Date(new Date().toDateString()))/864e5);
const lead=x=>x.cat==='Fridge'?7:90;
const stat=x=>{if(!left(x))return['已用完','out'];if(!x.exp)return null;const d=days(x.exp);return d<0?['已過期','bad']:d<=lead(x)?['即將到期','soon']:['效期正常','ok']};
const isDue=x=>!!x.exp&&left(x)>0&&days(x.exp)<=lead(x),sl=d=>d.replace(/-/g,'/');
function draw(){
  if(ready){$('n1').textContent=sum(items);$('n2').textContent=items.length;$('n3').textContent=new Set(items.map(x=>x.sub).filter(Boolean)).size}
  [...$('tabs').children].forEach(b=>{const c=b.dataset.c;b.setAttribute('aria-pressed',c===cat);b.classList.toggle('mt',!!c&&!items.some(x=>x.cat===c))});
  const n=items.filter(isDue).length;if(!n)due=false;
  $('due').hidden=!n;$('due').setAttribute('aria-pressed',due);$('duet').textContent=`即將到期 / 已過期　${n} 項`;$('dues').textContent=due?'顯示全部':'查看';
  $('places').innerHTML=[...new Set(items.map(x=>x.place).filter(Boolean))].sort().map(p=>`<option value="${esc(p)}">`).join('');
  $('epc').textContent=cur;fillSubs('qs',$('qc').value);list();
}
function list(){
  const q=$('s').value.trim().toLowerCase(),o=$('o').value;
  let a=items.filter(x=>(!cat||x.cat===cat)&&(!due||isDue(x))&&(!q||[x.name,x.place,x.note,x.cat,cz(x.cat),x.sub,sz(x.sub)].join(' ').toLowerCase().includes(q)));
  const n={};a.forEach(x=>{const k=x.sub||'';n[k]=(n[k]||0)+left(x)});
  const ks=Object.keys(n).sort((x,y)=>!x-!y||n[y]-n[x]||x.localeCompare(y)),many=ks.some(k=>k),all=sum(a);
  if(sub&&n[sub==='-'?'':sub]==null)sub='';
  $('chips').hidden=!many;
  $('chips').innerHTML=[['','ALL',all],...ks.map(k=>[k||'-',k?sz(k):'未分類',n[k]])].map(c=>`<button type="button" data-s="${esc(c[0])}" aria-pressed="${c[0]===sub}">${esc(c[1])}<i>${c[2]}</i></button>`).join('');
  if(sub)a=a.filter(x=>(x.sub||'-')===sub);
  a.sort(o==='nam'?(x,y)=>String(x.name).localeCompare(String(y.name),'zh-Hant'):o==='exp'?(x,y)=>(x.exp||'9').localeCompare(y.exp||'9'):(x,y)=>(y.at||0)-(x.at||0));
  const grp=o==='def'&&many&&!sub;if(grp)a.sort((x,y)=>ks.indexOf(x.sub||'')-ks.indexOf(y.sub||''));
  $('list').innerHTML=a.slice(0,lim).map((x,i)=>{
    const st=stat(x),h=grp&&(!i||(a[i-1].sub||'')!==(x.sub||''));
    return (h?`<li class="gh"><h2>${esc(x.sub?sz(x.sub):'未分類')}</h2><span>${n[x.sub||'']} 件</span></li>`:'')+`<li><button type="button" data-id="${esc(x.id)}">${x.photo&&src(x.photo)?`<img class="th" loading="lazy" alt="" src="${esc(src(x.photo))}">`:`<span class="th" aria-hidden="true">${esc([...String(x.name||'?')][0])}</span>`}<span class="tx"><b>${esc(x.name)}</b><em>${esc(x.sub?sz(x.sub):cz(x.cat))}</em>${x.note?`<span class="no">${esc(x.note)}</span>`:''}<span class="me"><span>庫存 <u>${left(x)}</u></span>${x.place?`<span>位置 <u>${esc(x.place)}</u></span>`:''}${x.exp?`<span>效期 <u>${esc(sl(x.exp))}</u></span>`:''}${st?`<span class="st ${st[1]}">${st[0]}</span>`:''}</span></span></button><button type="button" class="use" data-use="${esc(x.id)}" aria-label="使用一件 ${esc(x.name)}"${left(x)?'':' disabled'}><b>−1</b>${left(x)?'使用':'用完'}</button></li>`}).join('');
  $('more').hidden=a.length<=lim;$('none').hidden=!ready||a.length>0;
  $('none').innerHTML=!items.length?'<b>檔案還是空的</b>按右上方的 ＋，從你現在所在的房間開始記錄。':q?'<b>找不到符合的物品</b>換個關鍵字試試。':'<b>這一區還沒有物品</b>按 ＋ 加入第一件。';
}

async function shrink(f,max=1200){
  const u=URL.createObjectURL(f);
  try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,im.naturalWidth*k);c.height=Math.max(1,im.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return await new Promise((r,j)=>c.toBlob(b=>b?r(b):j(new Error('blob')),'image/jpeg',.82))}
  finally{URL.revokeObjectURL(u)}
}
const drop=id=>{if(id)assets?.delete(id).catch(()=>{})};
async function pick(input,label,n,then){
  const f=input.files[0];input.value='';if(!f)return;
  if(!assets)return note('這個瀏覽器無法儲存照片。',n);
  busy++;note('',n);const was=label.textContent;label.textContent='處理中…';
  try{const b=await shrink(f);then((await assets.upload(b)).id)}catch(e){label.textContent=was;note(e?.name==='QuotaExceededError'?why(e):'讀不到這張照片，請改用 JPEG 或 PNG。',n)}
  busy--;
}
const qShow=()=>{$('qpl').innerHTML=qPic?`<img alt="" src="${esc(src(qPic))}">已選照片`:'加照片'};
$('qf-pic').onchange=()=>pick($('qf-pic'),$('qpl'),'note',id=>{drop(qPic);qPic=id;qShow()});
$('qn').oninput=()=>{if(!catSet){const g=guess($('qn').value);$('qc').value=g==='Other'&&cat?cat:g;fillSubs('qs',$('qc').value)}};
$('qc').onchange=()=>{catSet=true;fillSubs('qs',$('qc').value)};
$('ec').onchange=()=>fillSubs('es',$('ec').value);
$('qf').onsubmit=async e=>{
  e.preventDefault();
  const name=$('qn').value.trim(),p=price($('qp').value);
  if(!name)return note('請先填名稱。');
  if(Number.isNaN(p))return note('價格請填數字。');
  if(!db||!ready)return note('清單還沒載入，所以沒有儲存。請稍後再試。');
  if(busy)return note('照片還在處理。');
  note('');
  const x={name,price:p,qty:1,cat:$('qc').value,sub:getSub('qs'),place:$('ql').value.trim(),bought:'',exp:$('qe').value,note:'',photo:qPic||'',at:Date.now()},keep={p:$('qp').value,c:catSet,ph:qPic},ref=db.collection('items').doc();
  $('qn').value=$('qp').value=$('qe').value='';qPic=null;catSet=false;qShow();$('qc').value=cat||'Other';fillSubs('qs',$('qc').value,'');$('qn').focus();
  try{await ref.set(x);say('已加入 '+name,async()=>{await ref.delete();drop(x.photo)})}
  catch(er){if(!$('qn').value){$('qn').value=name;$('qp').value=keep.p;$('qe').value=x.exp;$('qc').value=x.cat;fillSubs('qs',x.cat,x.sub);catSet=true;qPic=keep.ph;qShow()}note(why(er))}
};

const eShow=()=>{$('eimg').hidden=$('erm').hidden=!ePic;if(ePic)$('eimg').src=src(ePic);$('epl').textContent=ePic?'換照片':'加照片'};
const F={exp:'ex',name:'en',price:'ep',qty:'eq',cat:'ec',sub:'es',place:'el',bought:'edt',note:'et'};
function open(x,v){editing=x;ePic=v?v.photo:x.photo;for(const k in F)$(F[k]).value=v?v[k]:x[k]??'';fillSubs('es',$('ec').value,(v||x).sub||'');eShow();note('','enote');if(!$('ed').open)$('ed').showModal()}
const shut=()=>{if(editing&&ePic&&ePic!==editing.photo)drop(ePic);editing=null;$('ed').close()};
$('ed').oncancel=e=>{e.preventDefault();shut()};$('ecl').onclick=shut;
$('list').onclick=e=>{const b=e.target.closest('[data-id]'),x=b&&items.find(i=>i.id===b.dataset.id);if(x)open(x)};
const pend={},chain={};
function move(id,by){
  const x=items.find(i=>i.id===id);if(!x||!db)return Promise.resolve();
  const to=Math.max(0,left(x)+by);x.qty=pend[id]=to;draw();
  const run=chain[id]=(chain[id]||Promise.resolve()).then(()=>db.doc('items/'+id).update({qty:to})).catch(e=>{if(chain[id]===run){delete pend[id];load?.()}say(why(e));throw e}).finally(()=>{if(chain[id]===run){delete pend[id];delete chain[id]}});
  return run;
}
$('list').addEventListener('click',e=>{
  const b=e.target.closest('[data-use]'),x=b&&items.find(i=>i.id===b.dataset.use);if(!x||!left(x))return;
  const id=x.id;move(id,-1).catch(()=>{});
  const n=left(x);say(n?`已使用 1 件，${x.name} 剩 ${n} 件`:`${x.name} 用完了`,()=>move(id,1));
  $('list').querySelector(`[data-use="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
});
const setPic=id=>{if(ePic&&ePic!==editing?.photo)drop(ePic);ePic=id;eShow()};
$('e-pic').onchange=()=>{const at=editing;pick($('e-pic'),$('epl'),'enote',id=>editing===at&&at?setPic(id):drop(id))};
$('erm').onclick=()=>setPic('');
$('ef').onsubmit=async e=>{
  e.preventDefault();const x=editing,p=price($('ep').value);if(!x)return;
  if(Number.isNaN(p))return note('價格請填數字。','enote');
  if(busy)return note('照片還在處理。','enote');
  const name=$('en').value.trim();if(!name)return note('請先填名稱。','enote');
  const n={name,price:p,qty:(v=>isNaN(v)?1:Math.max(0,v))(parseInt($('eq').value)),cat:$('ec').value,sub:getSub('es'),place:$('el').value.trim(),bought:$('edt').value,exp:$('ex').value,note:$('et').value,photo:ePic||'',at:x.at||Date.now()};
  try{await db.doc('items/'+x.id).set(n);if(x.photo&&x.photo!==n.photo)drop(x.photo);editing=null;$('ed').close();say('已儲存 '+name)}catch(er){note(why(er),'enote')}
};
$('edl').onclick=async()=>{
  const x=editing;if(!x)return;const {id,...d}=x,ref=db.doc('items/'+id);
  try{await ref.delete();shut();say('已刪除 '+x.name,()=>ref.set(d),()=>drop(x.photo))}catch(er){note(why(er),'enote')}
};

$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;sub='';lim=60;draw();b.scrollIntoView({block:'nearest',inline:'center'});if(cat&&!catSet){$('qc').value=cat;fillSubs('qs',cat,'')}}};
$('chips').onclick=e=>{const b=e.target.closest('[data-s]');if(b){const at=$('chips').scrollLeft;sub=b.dataset.s;lim=60;list();$('chips').scrollLeft=at;$('chips').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};
$('due').onclick=()=>{due=!due;sub='';lim=60;draw()};
const panel=v=>{$('add').hidden=!v;$('plus').setAttribute('aria-expanded',v);$('plus').textContent=v?'×':'＋';$('plus').setAttribute('aria-label',v?'關閉新增':'新增物品')};
$('plus').onclick=()=>{panel($('add').hidden);if(!$('add').hidden)$('qn').focus()};
$('s').oninput=()=>{lim=60;list()};$('o').onchange=list;$('more').onclick=()=>{lim+=60;list()};
$('cur').onchange=async()=>{const was=cur;cur=$('cur').value;draw();try{await db.doc('settings/main').set({currency:cur})}catch(e){cur=was;$('cur').value=was;draw();say(why(e))}};
// Phones get the share sheet (Files, Drive, mail…); everything else downloads.
async function save(name,type,text){
  const f=new File([text],name,{type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){
    try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
  }
  const u=URL.createObjectURL(f),a=document.createElement('a');
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
$('csv').onclick=async()=>{
  const c=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const rows=[['Name','Price each','Quantity','Currency','Category','Subcategory','Place','Date bought','Expiry','Notes'],...items.map(x=>[x.name,x.price,x.qty,cur,x.cat,x.sub,x.place,x.bought,x.exp,x.note])];
  await save('my-stuff.csv','text/csv','\ufeff'+rows.map(r=>r.map(c).join(',')).join('\r\n'));
};

const toData=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>j(f.error);f.readAsDataURL(b)});
const toBlob=s=>{const m=/^data:(image\/[\w.+-]+);base64,(.*)$/s.exec(s);if(!m)throw new Error('photo');return new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:m[1]})};
$('bak').onclick=async()=>{
  if(!ready)return;
  try{
    const used=new Set(items.map(x=>x.photo).filter(Boolean)),photos=[];
    for(const p of await store.exportPhotos())if(used.has(p.id))photos.push({id:p.id,data:await toData(p.blob)});
    await save('my-stuff-backup.json','application/json',JSON.stringify({app:'my-stuff',version:1,currency:cur,items,photos}));
  }catch(e){say('備份沒有完成，請再試一次。')}
};

// A public copy: only name, category, stock and a small photo. No prices, places, notes or dates.
$('pub').onclick=async()=>{
  if(!ready)return;
  if(!items.length)return say('還沒有物品可以公開。');
  try{
    const pics=new Map((await store.exportPhotos()).map(p=>[p.id,p.blob])),out=[];
    for(const x of [...items].sort((a,b)=>(b.at||0)-(a.at||0)))out.push({name:x.name,cat:cz(x.cat),sub:x.sub?sz(x.sub):'',qty:left(x),photo:pics.has(x.photo)?await toData(await shrink(pics.get(x.photo),480)):''});
    await save('list.json','application/json',JSON.stringify({updated:new Date().toLocaleDateString('zh-TW'),items:out}));
  }catch(e){say('公開清單沒有完成，請再試一次。')}
};

const str=(v,n)=>String(v??'').trim().slice(0,n),day=v=>/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
const num=(v,d)=>v==null||v===''||!isFinite(v)||+v<0?d:+v;
const clean=x=>({id:str(x.id,200)||store.newId(),name:str(x.name,120),price:num(x.price,null),qty:Math.floor(num(x.qty,1)),cat:CATS.includes(x.cat)?x.cat:'Other',sub:str(x.sub,40),place:str(x.place,60),bought:day(x.bought),exp:day(x.exp),note:String(x.note??'').slice(0,2000),photo:str(x.photo,200),at:num(x.at,Date.now())});
function parseCsv(t){
  const rows=[[]];let v='',q=false;t=t.replace(/^\ufeff/,'');
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(q){if(c!=='"')v+=c;else if(t[i+1]==='"'){v+='"';i++}else q=false}
    else if(c==='"')q=true;
    else if(c===','){rows.at(-1).push(v);v=''}
    else if(c==='\n'){rows.at(-1).push(v);v='';rows.push([])}
    else if(c!=='\r')v+=c;
  }
  if(q)throw new Error('csv');
  rows.at(-1).push(v);return rows.filter(r=>r.some(Boolean));
}
const COL={Name:'name','Price each':'price',Quantity:'qty',Currency:'currency',Category:'cat',Subcategory:'sub',Place:'place','Date bought':'bought',Expiry:'exp',Notes:'note'};
const same=x=>JSON.stringify(['name','price','qty','cat','sub','place','bought','exp','note'].map(k=>x[k]??''));
function fromCsv(t){
  const [head,...rows]=parseCsv(t),cols=head.map(h=>COL[h.trim()]);
  if(!cols.includes('name'))throw new Error('csv');
  const now=Date.now(),raw=rows.map(r=>Object.fromEntries(cols.map((k,i)=>[k,(r[i]??'').replace(/^'(?=[=+\-@\t])/,'')])));
  const have=new Set(items.map(x=>same(clean(x))));
  // The export lists items by id, not by age, so keep file order when sorting by newest.
  return{items:raw.map((x,i)=>clean({...x,at:now-i})).filter(x=>x.name&&!have.has(same(x))),currency:raw[0]?.currency};
}
function fromBackup(t){
  const d=JSON.parse(t);if(d?.app!=='my-stuff'||!Array.isArray(d.items))throw new Error('backup');
  return{items:d.items.map(clean).filter(x=>x.name),photos:(d.photos||[]).map(p=>({id:str(p.id,200),blob:toBlob(p.data)})),currency:d.currency};
}
$('imp').onclick=()=>$('impf').click();
$('impf').onchange=async()=>{
  const f=$('impf').files[0];$('impf').value='';if(!f||!ready)return;
  let d;
  try{const t=await f.text();d=/^\s*\{/.test(t)?fromBackup(t):fromCsv(t)}catch(e){return say('讀不懂這個檔案，請選擇備份檔或匯出的 CSV。')}
  if(!d.items.length)return say('沒有新的物品可以匯入。');
  // Only an empty list takes over the file's currency; otherwise existing prices would change meaning.
  try{await store.importAll({...d,currency:!items.length&&CUR.includes(d.currency)?d.currency:''});say(`已匯入 ${d.items.length} 種物品`)}catch(e){say(why(e))}
};

let ask=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('inst').hidden=false});
addEventListener('appinstalled',()=>{$('inst').hidden=true});
$('inst').onclick=()=>{ask?.prompt();ask=null;$('inst').hidden=true};

const sync=(t,k)=>{$('sy').textContent=t;$('sy').classList.toggle('on',!!k)};
async function boot(){
  const lost=()=>{ready=false;sync('無法儲存');note('這個瀏覽器無法儲存資料。請關閉私密瀏覽，或換個瀏覽器再開啟。')};
  try{await store.open()}catch(e){return lost()}
  db=store.db;assets=store.photos;
  db.doc('settings/main').onSnapshot(s=>{if(CUR.includes(s?.currency)){cur=s.currency;$('cur').value=cur;draw()}},()=>{});
  let last;load=()=>{if(last)take(last)};
  const take=a=>{
    last=a;items=a.map(d=>({...d,...(d.id in pend?{qty:pend[d.id]}:{})}));
    ready=true;sync('已存在本機',1);draw();
  };
  db.collection('items').onSnapshot(take,lost);
}
draw();boot();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
