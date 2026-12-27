// Задачи и память: то, что ИИ может делать сам
const Tools = (() => {
  const day = (d = new Date()) => new Date(d - d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const S = {type:'string'};
  const fn = (name, description, properties, required) =>
    ({type:'function', name, description, parameters:{type:'object', properties, required}});
  const task = {title:S, date:{type:'string',description:'YYYY-MM-DD'},
    horizon:{type:'string',enum:['day','week','month','year','wait'],description:'wait: ждём чего-то от другого человека, date это когда напомнить ему'},
    repeat:{type:'string',enum:['none','daily','weekly']}};
  const list = [
    fn('add_task','Добавить задачу',task,['title','date','horizon']),
    fn('update_task','Изменить или перенести задачу',{id:S,...task},['id']),
    fn('complete_task','Закрыть задачу',{id:S},['id']),
    fn('delete_task','Удалить задачу',{id:S},['id']),
    fn('save_fact','Запомнить долгосрочный факт о пользователе. Без паролей и номеров документов',{text:S},['text'])
  ];
  // сколько дел в день человек реально закрывает
  function capacity(d) {
    const days = {};
    d.tasks.forEach(t => (t.doneDates || []).forEach(x => days[x] = (days[x] || 0) + 1));
    const last = Object.keys(days).sort().slice(-7).map(k => days[k]);
    return last.length < 3 ? 5 : Math.max(1, Math.round(last.reduce((a,b) => a+b) / last.length));
  }
  function run(d, name, a) {
    if (name === 'save_fact') { d.memory.facts.push({id:'f_'+Date.now(), text:a.text}); return 'Запомнено'; }
    let t = d.tasks.find(x => x.id === a.id);
    if (name === 'add_task') {
      t = {id:'t_'+Date.now()+Math.floor(Math.random()*1000), status:'open', moveCount:0, doneDates:[], repeat:'none', ...a};
      d.tasks.push(t);
    } else if (!t) return 'Задача не найдена';
    else if (name === 'update_task') {
      if (a.date && a.date > t.date) t.moveCount++;
      Object.assign(t, a);
    } else if (name === 'complete_task') {
      t.doneDates.push(day());
      if (t.repeat === 'none') t.status = 'done';
      else {
        const n = new Date(t.date + 'T12:00');
        do n.setDate(n.getDate() + (t.repeat === 'daily' ? 1 : 7)); while (day(n) <= day());
        t.date = day(n);
      }
    } else if (name === 'delete_task') {
      if (!confirm(`Удалить задачу «${t.title}»?`)) return 'Пользователь отменил удаление';
      d.tasks.splice(d.tasks.indexOf(t), 1);
    }
    const n = d.tasks.filter(x => x.status === 'open' && x.horizon === 'day' && x.date === t.date).length;
    return `Готово, id ${t.id}.` + (n > capacity(d) ? ` Внимание: на ${t.date} уже ${n} дел, а реально пользователь закрывает около ${capacity(d)}. Предложи перенести лишнее.` : '');
  }
  const context = d => `\nСегодня ${day()} (${new Date().toLocaleDateString('ru',{weekday:'long'})}). Суббота и воскресенье для отдыха: не ставь дела без просьбы.
Реальная мощность: ${capacity(d)} дел в день. Если задача переносилась 3+ раза, предложи раздробить её или честно отказаться.
Факты: ${d.memory.facts.map(f => f.text).join('; ')}
Открытые задачи: ${JSON.stringify(d.tasks.filter(t => t.status === 'open').map(({doneDates, ...t}) => t))}`;
  return {list, run, context, capacity, day};
})();
