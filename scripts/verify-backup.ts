import { backupFileName, buildBackup, parseBackup, restoreBackup, KV } from '../mobile/src/services/backup';

class Mem implements KV {
  m = new Map<string, string>();
  async getAllKeys() { return [...this.m.keys()]; }
  async multiGet(keys: readonly string[]) { return keys.map((k) => [k, this.m.get(k) ?? null] as const); }
  async multiSet(p: [string, string][]) { p.forEach(([k, v]) => this.m.set(k, v)); }
}
let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log('FAIL', msg); } };

(async () => {
  const a = new Mem();
  a.m.set('vinnoli_profiles', JSON.stringify([{ id: 'p1', name: 'Ä Tamil தமிழ் "quote"\n' }, { id: 'p2' }]));
  a.m.set('vinnoli_lang', 'ta');
  a.m.set('vinnoli_dark', '1');
  a.m.set('vinnoli_life_events', JSON.stringify({ p1: [{ id: 'e1', title: 'வேலை 🎉' }] }));
  a.m.set('vinnoli_holidays_v1', 'cache'); // skipped
  a.m.set('vinnoli.resources.v1', 'cache'); // skipped
  a.m.set('vinnoli_ai_key', 'SECRET'); // Simulate an older or misplaced copy.
  a.m.set('vinnoli_device_lock', 'on');
  a.m.set('vinnoli_ai_thread_p1:one', JSON.stringify({ turns: [{ role: 'user', content: 'வணக்கம்' }, { role: 'assistant', content: 'தமிழ்' }] }));
  a.m.set('other_app_key', 'x'); // foreign

  const b = await buildBackup(a, new Date('2026-12-06T10:00:00Z'));
  ok(!('vinnoli_holidays_v1' in b.data) && !('vinnoli.resources.v1' in b.data), 'caches excluded');
  ok(!('other_app_key' in b.data), 'foreign keys excluded');
  ok(!('vinnoli_ai_key' in b.data) && !('vinnoli_device_lock' in b.data), 'device settings and API secrets excluded');
  ok(JSON.parse(b.data['vinnoli_ai_thread_p1:one']).turns.length === 2, 'conversation turns included');
  ok(b.data.vinnoli_lang === 'ta', 'lang present');
  ok(backupFileName(new Date('2026-12-06T10:00:00Z')) === 'vinnoli-backup-2026-12-06.json', 'filename');

  // round trip through text (what is shared / pasted), incl. unicode, quotes, newlines, and surrounding whitespace
  const text = '\n  ' + JSON.stringify(b, null, 1) + '  \n';
  const p = parseBackup(text);
  ok(p.ok, 'parse ok');
  if (p.ok) {
    ok(p.profiles === 2, 'profile count 2, got ' + p.profiles);
    const c = new Mem();
    c.m.set('vinnoli_lang', 'en'); // existing value must be overwritten
    c.m.set('vinnoli_unrelated_new', 'keep'); // untouched
    const n = await restoreBackup(p.backup, c);
    ok(n === p.keys, 'restored count');
    for (const k of Object.keys(b.data)) ok(c.m.get(k) === b.data[k], 'value identical for ' + k);
    ok(c.m.get('vinnoli_lang') === 'ta', 'overwrote lang');
    ok(c.m.get('vinnoli_unrelated_new') === 'keep', 'unrelated key kept');
    ok(JSON.parse(c.m.get('vinnoli_profiles')!)[0].name === 'Ä Tamil தமிழ் "quote"\n', 'unicode survives');
  }

  // bad inputs
  const r = (s: string) => { const x = parseBackup(s); return x.ok ? 'ok' : x.reason; };
  ok(r('') === 'empty', 'empty');
  ok(r('   ') === 'empty', 'blank');
  ok(r('hello') === 'notjson', 'notjson');
  ok(r('{"a":1}') === 'notbackup', 'notbackup');
  ok(r('null') === 'notbackup', 'null');
  ok(r('[]') === 'notbackup', 'array');
  ok(r(JSON.stringify({ app: 'vinnoli-backup', version: 99, data: { vinnoli_lang: 'ta' } })) === 'newer', 'newer');
  ok(r(JSON.stringify({ app: 'vinnoli-backup', version: 1, data: { evil: 'x', vinnoli_holidays_v1: 'c' } })) === 'nodata', 'foreign keys rejected');
  ok(r(JSON.stringify({ app: 'vinnoli-backup', version: 1, data: { vinnoli_lang: 5 } })) === 'nodata', 'non-string value rejected');
  ok(r(JSON.stringify({ app: 'vinnoli-backup', version: 1, data: { vinnoli_profiles: 'not json', vinnoli_lang: 'en' } })) === 'ok', 'corrupt profiles tolerated');
  ok(r(JSON.stringify({ app: 'vinnoli-backup', version: 1, data: { vinnoli_ai_key: 'secret', vinnoli_device_lock: 'off' } })) === 'nodata', 'import cannot overwrite device lock or API key');
  // truncated paste
  ok(r(text.slice(0, text.length - 40)) === 'notjson', 'truncated');
  // empty store backup
  const e = await buildBackup(new Mem());
  ok(r(JSON.stringify(e)) === 'nodata', 'empty store gives nodata on import');

  console.log(fails ? `${fails} FAILED` : 'backup: all checks passed');
  process.exit(fails ? 1 : 0);
})();
