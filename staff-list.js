/* One staff list per pub (4 Dec 2026). Kept in the Compliance sheet's Settings as "staff_list" (a JSON list of names),
   edited on the Office (pub-report/staff-list.html). Every Checklists page loads this file:
     HPStaff.get(pub)   the list saved on this device last time (instant), or null
     HPStaff.load(pub)  a Promise of the current list from the sheet, or null when none has been saved (pages then fall back)
     HPStaff.onNow(row) for tonight's rota rows {name,start,end}: at the Black Rose, true from an hour before the shift starts;
                        at the Banshee always true (everyone on tonight's rota shows)
   Source: builders/compliance/staff-list.js, copied to the root of both Checklists sites. */
(function () {
  var URL = 'https://script.google.com/macros/s/AKfycbzGitKoipTO-LeDPf3-cK9pkxfSlHqD_dTdcOQLMYlRmSmRmf6wNLBjfhIO_rC-wRPX/exec';
  function pubOf(p) { return p || (/rose/i.test((window.BL_CFG && BL_CFG.venueKey) || '') ? 'br' : 'bl'); }
  function key(p) { return 'hp_staff_' + p; }
  function clean(v) { return Array.isArray(v) ? v.map(function (n) { return String(n || '').trim(); }).filter(Boolean) : null; }
  function get(p) { p = pubOf(p); try { var v = clean(JSON.parse(localStorage.getItem(key(p)) || 'null')); return v && v.length ? v : null; } catch (e) { return null; } }
  var inflight = {}, setts = {};
  /* this pub's Settings rows: the quick "settings" read (4 Dec 2026), or the whole compliance read if the script hasn't been updated yet */
  function settings(p) {
    p = pubOf(p);
    if (setts[p]) return setts[p];
    var get = function (a) { return fetch(URL + '?action=' + a + '&pub=' + p + '&t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }); };
    setts[p] = get('settings').then(function (d) { return d && Array.isArray(d.Settings) ? d : get('compliance'); })
      .then(function (d) { return (d && d.Settings) || []; });
    setts[p].catch(function () { delete setts[p]; });
    return setts[p];
  }
  function load(p) {
    p = pubOf(p);
    if (inflight[p]) return inflight[p];
    inflight[p] = settings(p)
      .then(function (rows) {
        var s = (rows || []).filter(function (x) { return x.Key === 'staff_list'; })[0], v = null;
        try { v = s ? clean(JSON.parse(s.Value || '[]')) : null; } catch (e) { v = null; }
        if (v && v.length) { try { localStorage.setItem(key(p), JSON.stringify(v)); } catch (e) {} return v; }
        try { localStorage.removeItem(key(p)); } catch (e) {}
        return null;
      })
      .catch(function () { return get(p); });
    return inflight[p];
  }
  function onNow(row, p) {
    if (pubOf(p) !== 'br') return true;
    var m = String((row && row.start) || '').match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?\.?m?/i);
    if (!m) return true;                                  // no start time: show them
    var h = +m[1], mi = +(m[2] || 0);
    if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
    var now = new Date(), day = new Date(now);
    if (now.getHours() < 6) day.setDate(day.getDate() - 1);   // the trading day runs 6am to 6am
    var st = new Date(day); st.setHours(h, mi, 0, 0);
    if (h < 6) st.setDate(st.getDate() + 1);              // a start after midnight belongs to the same night
    return now.getTime() >= st.getTime() - 3600000;       // show from an hour before they start
  }
  window.HPStaff = { get: get, load: load, onNow: onNow, settings: settings };
})();
