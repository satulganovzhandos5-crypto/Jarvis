// Панель «Дела и память», голос
(() => {
  const names = {day:'День', week:'Неделя', month:'Месяц', year:'Год', wait:'Жду от других'};
  function add(tag, text, parent) {
    const el = document.createElement(tag); el.textContent = text; parent.append(el); return el;
  }
  function draw() {
    const box = $('list'); box.textContent = '';
    add('p', `Ваш реальный темп: около ${Tools.capacity(data)} дел в день (первые дни считается 5).`, box);
    for (const h in names) {
      add('h3', names[h], box);
      data.tasks.filter(t => t.status === 'open' && t.horizon === h)
        .sort((a,b) => a.date.localeCompare(b.date)).forEach(t => {
          add('p', `${t.date}  ${t.title}${t.moveCount >= 3 ? '  (зависла)' : ''}`, box);
          add('button', 'Выполнено', box).onclick = () => act('complete_task', t.id);
          add('button', 'Удалить', box).onclick = () => act('delete_task', t.id);
        });
    }
    add('h3', 'Память', box);
    data.memory.facts.forEach(f => {
      add('p', f.text, box);
      add('button', 'Забыть', box).onclick = () => {
        if (!confirm('Удалить этот факт?')) return;
        data.memory.facts = data.memory.facts.filter(x => x !== f); Storage.save(data); draw();
      };
    });
  }
  function act(name, id) { Tools.run(data, name, {id}); Storage.save(data); draw(); }
  $('openPanel').onclick = () => { draw(); $('panel').showModal(); };
  $('closePanel').onclick = () => $('panel').close();

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hint = () => alert('Здесь распознавание речи не работает. Используйте микрофон на клавиатуре iPhone.');
  $('mic').onclick = () => {
    if (!Rec) return hint();
    const r = new Rec(); r.lang = 'ru-RU';
    r.onresult = e => $('input').value += e.results[0][0].transcript;
    r.onerror = hint; r.start();
  };
  $('speak').onclick = () => {
    if (speechSynthesis.speaking) return speechSynthesis.cancel();
    const last = [...chat().messages].reverse().find(m => m.role === 'model');
    if (!last) return;
    const u = new SpeechSynthesisUtterance(last.text); u.lang = 'ru-RU'; speechSynthesis.speak(u);
  };
})();
