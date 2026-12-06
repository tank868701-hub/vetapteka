// VETAPTEKA — ikki telefon uchun umumiy baza
// PIN kodni o'zingiz o'ylab toping va ilovaga ham xuddi shuni yozing:
const PIN = '1234';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const req = JSON.parse(e.postData.contents);
    if (String(req.pin) !== PIN) return out({ error: 'pin' });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName('baza');
    if (!sh) {
      sh = ss.insertSheet('baza');
      sh.appendRow(['kalit', 'turi', 'sana', 'tavsif', 'summa', 'vaqt', 'json']);
      sh.setFrozenRows(1);
    }
    const now = Date.now();
    const last = sh.getLastRow();
    const data = last > 1 ? sh.getRange(2, 1, last - 1, 7).getValues() : [];
    const idx = {};
    data.forEach(function (r, i) { idx[r[0]] = i; });
    const push = req.push || [];
    push.forEach(function (p) {
      const v = p.view || ['', '', ''];
      const row = [p.k, p.kind, v[0], v[1], v[2], now, p.json];
      if (p.k in idx) data[idx[p.k]] = row; else { idx[p.k] = data.length; data.push(row); }
    });
    if (push.length && data.length) {
      sh.getRange(2, 6, data.length, 2).setNumberFormat('@');
      sh.getRange(2, 1, data.length, 7).setValues(data);
    }
    const since = Number(req.since || 0);
    const rows = data.filter(function (r) { return Number(r[5]) > since; })
                     .map(function (r) { return { kind: r[1], json: String(r[6]) }; });
    return out({ ok: 1, now: now, rows: rows });
  } catch (err) {
    return out({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return out({ ok: 1, msg: 'Vetapteka bazasi ishlayapti' }); }

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
