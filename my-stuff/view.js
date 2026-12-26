// Read-only page. Shows list.json, the file made by 公開清單 in the app.
{
const $ = i => document.getElementById(i);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
let items = [], cat = '';

function draw() {
  const q = $('s').value.trim().toLowerCase();
  const a = items.filter(x => (!cat || x.cat === cat) && (!q || [x.name, x.cat, x.sub].join(' ').toLowerCase().includes(q)));
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.c === cat);
  $('list').replaceChildren(...a.map(x => {
    const li = el('li'), row = el('div', 'row'), tx = el('span', 'tx');
    let th;
    if (/^data:image\/jpeg;base64,/.test(x.photo)) { th = el('img', 'th'); th.alt = ''; th.src = x.photo }
    else { th = el('span', 'th', [...x.name][0]); th.setAttribute('aria-hidden', 'true') }
    const me = el('span', 'me'), n = el('span', '', '庫存 ');
    n.append(el('u', '', x.qty)); me.append(n);
    tx.append(el('b', '', x.name), el('em', '', x.sub || x.cat), me);
    row.append(th, tx); li.append(row);
    return li;
  }));
  $('none').hidden = a.length > 0;
  $('none').textContent = items.length ? '找不到符合的物品' : '清單是空的';
}

async function start() {
  const r = await fetch('list.json');
  if (r.status === 404) { $('none').textContent = '這份清單還沒有公開。'; return }
  const d = await r.json();
  items = d.items.map(x => ({ name: String(x.name || '?'), cat: String(x.cat || ''), sub: String(x.sub || ''), qty: Number(x.qty) || 0, photo: String(x.photo || '') }));
  $('n1').textContent = items.reduce((n, x) => n + x.qty, 0);
  $('n2').textContent = items.length;
  $('when').textContent = d.updated ? '更新於 ' + d.updated : '';
  $('tabs').replaceChildren(...['', ...new Set(items.map(x => x.cat).filter(Boolean))].map(c => { const b = el('button', '', c || '總覽'); b.type = 'button'; b.dataset.c = c; return b }));
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; draw() } };
  $('s').oninput = draw;
  draw();
}
start().catch(() => { $('none').textContent = '清單載入失敗，請重新整理。' });
}
