// Адаптер ИИ. На этапе 2 меняются только URL и заголовки.
const Api = (() => {
  const URL_ = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const MODES = {
    talk:'Ты личный помощник Джарвис. Отвечай на языке пользователя.',
    plan:'Ты помощник по планированию. Суббота и воскресенье свободны для отдыха. Сохраняй и меняй задачи функциями.',
    research:'Ты исследователь. У тебя нет доступа к поиску в интернете: предупреждай, что свежие факты надо проверить.',
    edit:'Ты редактор. Исправляй текст и кратко объясняй правки.',
    english:'You are an English practice partner. Speak English and gently correct mistakes.'
  };
  return {
    async send({key, model, mode, messages, context, tools, onCall, signal}) {
      const input = messages.flatMap(m =>
        m.role === 'user' ? [{type:'user_input',content:[{type:'text',text:m.text}]}]
        : m.steps && m.model === model ? m.steps
        : [{type:'model_output',content:[{type:'text',text:m.text}]}]);
      const done = [];
      for (let round = 0; round < 6; round++) {
      let res;
      try {
        res = await fetch(URL_, {method:'POST', signal,
          headers:{'Content-Type':'application/json','x-goog-api-key':key},
          body:JSON.stringify({model, input, tools, system_instruction:MODES[mode] + context(), store:false, generation_config:{thinking_level:'low'}})});
      } catch (e) {
        if (e.name === 'AbortError') throw new Error('Остановлено.');
        throw new Error('Нет связи с Gemini. Проверьте интернет; возможна и блокировка CORS.');
      }
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error('Лимит бесплатного ключа исчерпан. Подождите или смените модель.');
      if (!res.ok) throw new Error(`Ошибка ${res.status}: ${data.error?.message || 'без описания'}`);
      const steps = data.steps || [];
      input.push(...steps); done.push(...steps);
      const calls = steps.filter(s => s.type === 'function_call');
      if (calls.length) {
        for (const c of calls) {
          const r = {type:'function_result', name:c.name, call_id:c.id,
            result:[{type:'text', text:onCall(c.name, c.arguments || {})}]};
          input.push(r); done.push(r);
        }
        continue;
      }
      const text = steps.filter(s => s.type === 'model_output')
        .flatMap(s => s.content || []).map(c => c.text || '').join('');
      if (!text) throw new Error('Gemini вернул пустой ответ.');
      return {text, steps:done};
      }
      throw new Error('Слишком много действий подряд. Проверьте список дел.');
    }
  };
})();
