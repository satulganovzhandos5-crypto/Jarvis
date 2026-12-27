const $ = id => document.getElementById(id);
let data;
try { data = Storage.load(); }
catch (e) { alert('Не удалось прочитать данные. Они не изменены.'); throw e; }
let mode = 'talk', busy = false;

function chat() {
  let c = data.chats.find(x => x.mode === mode);
  if (!c) data.chats.push(c = {id:'c_' + Date.now(), mode, messages:[]});
  return c;
}
function bubble(cls, text) {
  const el = document.createElement('div');
  el.className = 'msg ' + cls; el.textContent = text;
  $('log').append(el); el.scrollIntoView({block:'end'});
  return el;
}
function render() {
  $('log').textContent = '';
  const m = chat().messages;
  if (!m.length) bubble('note', 'Добавьте ключ в настройках и напишите первое сообщение.');
  m.forEach(x => bubble(x.role, x.text));
}
function theme() {
  const t = data.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
$('form').onsubmit = async e => {
  e.preventDefault();
  const text = $('input').value.trim(), key = Storage.getKey();
  if (!text || busy) return;
  if (!key) return $('settings').showModal();
  busy = true; $('send').disabled = $('mode').disabled = true;
  const c = chat(), model = data.settings.model;
  const msg = {role:'user', text, at:new Date().toISOString()};
  c.messages.push(msg); render(); $('input').value = '';
  const wait = bubble('note', 'Думаю…');
  try {
    const r = await Api.send({key, model, mode, messages:c.messages.slice(-20)});
    c.messages.push({role:'model', ...r, model, at:new Date().toISOString()});
    Storage.save(data); render();
  } catch (err) {
    c.messages.splice(c.messages.indexOf(msg), 1);
    wait.textContent = err.message; $('input').value = text;
  }
  busy = false; $('send').disabled = $('mode').disabled = false;
};
$('mode').onchange = e => { mode = e.target.value; render(); };
$('openSettings').onclick = () => {
  $('key').value = Storage.getKey();
  $('model').value = data.settings.model; $('theme').value = data.settings.theme;
  $('settings').showModal();
};
$('close').onclick = () => $('settings').close();
$('key').onchange = e => Storage.setKey(e.target.value);
$('model').onchange = e => { data.settings.model = e.target.value; Storage.save(data); };
$('theme').onchange = e => { data.settings.theme = e.target.value; Storage.save(data); theme(); };
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}));
  a.download = 'jarvis-backup.json'; a.click();
};
$('import').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = Storage.parseBackup(await f.text());
    if (confirm('Заменить все текущие данные данными из бэкапа?')) {
      data = d; Storage.save(data); theme(); render();
    }
  } catch (err) { alert('Не получилось: ' + err.message); }
  e.target.value = '';
};
theme(); render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
