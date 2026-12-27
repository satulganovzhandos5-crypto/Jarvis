// Адаптер хранилища. На этапе 2 здесь появятся запросы к Worker + D1.
const Storage = (() => {
  const DATA = 'jarvis:data', KEY = 'jarvis:apiKey';
  const empty = () => ({schemaVersion:1,updatedAt:'',tasks:[],goals:[],notes:[],
    memory:{profile:'',facts:[]},chats:[],
    settings:{lang:'ru',theme:'auto',model:'gemini-helium',restDays:['SA','SU'],tts:false}});
  return {
    load() {
      const raw = localStorage.getItem(DATA);
      return raw ? JSON.parse(raw) : empty();
    },
    save(d) { d.updatedAt = new Date().toISOString(); localStorage.setItem(DATA, JSON.stringify(d)); },
    getKey: () => localStorage.getItem(KEY) || '',
    setKey: k => localStorage.setItem(KEY, k.trim()),
    parseBackup(text) {
      const d = JSON.parse(text);
      if (d.schemaVersion !== 1 || !Array.isArray(d.tasks) || !Array.isArray(d.chats) || !d.settings)
        throw new Error('это не бэкап Джарвиса');
      return d;
    }
  };
})();
