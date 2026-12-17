/* Staff Hub v2 (preview): rearranges the existing Staff Hub. Nothing here changes what the page loads or saves.
   Order: To do now (needs attention + from the office) > Tonight > Closing jobs > Shift alerts > Last night (compact)
          > Hero of the week > New reviews > Snags > Staff folder > Outside > Headlines > Search. */
(function () {
  if (window.__hub2) return; window.__hub2 = 1;
  var $ = function (id) { return document.getElementById(id); };
  var openPubs = {}, openMsgs = {};
  function section(id, title) {
    var s = $(id); if (s) return s;
    s = document.createElement('section'); s.id = id;
    s.innerHTML = '<h2 class="sec-h">' + title + '</h2>'; return s;
  }
  // staff pages pulled onto the Staff Hub (they come off the Checklists and Dashboard rows in the preview)
  // iPad (touch screen) or a narrow window gets the new layout; a desktop with a mouse keeps the classic one
  var IPAD = false;
  try { IPAD = window.matchMedia('(hover:none) and (pointer:coarse)').matches || window.innerWidth < 1100; } catch (e) {}
  function pagesList() {
    var V = (window.BOARD && BOARD.venue) || 'bl', site = V === 'br' ? 'https://blackrose.hauntedpubs.co.uk' : 'https://banshee.hauntedpubs.co.uk';
    var nas = 'http://' + (/^(192\.168\.1\.40|100\.90\.189\.89|eddrock79nas)/i.test(location.hostname) ? location.hostname : '100.90.189.89') + ':' + (V === 'br' ? '8102' : '8101');
    var q = function (u) { return u; };
    return [
      ['Rotas', "Who's working when", q(site + '/rotas/')],
      ['Training', 'Alcohol sales, health and safety, courses and the iPad: all in one place', q(site + '/training/')],   // 4 Dec 2026: one Training page
      ['Compliance', 'Fire checks, training, documents and door staff', q(site + '/compliance/')],
      ['Toilets & refusals', 'One tap per toilet, refusals tab too', q(site + '/refusals/')],
      ['Health and safety', 'Policies, chemicals and fire: search them', q(nas + '/hs.html')],
      V === 'br' ? ['Kitchen', 'Food safety diary, fridges and allergens', q(nas + '/kitchen.html')] : ['Fridge temperatures', 'Fridge and freezer readings', q(nas + '/temps-record.html')],
      ['Lost property', 'Log an item or hand one back', q(site + '/lost-property/')],
      ['Cocktails', 'Recipes and what you can make', q(site + '/cocktails/')],
      V === 'bl' ? ['Drinks menu', 'The customer menu, no 2-hour timer', 'https://menu.hauntedpubs.co.uk/?bansheestaff='] : ['Drinks menu', 'The customer menu', 'https://menubr.hauntedpubs.co.uk/?menu_access=active'],
      V === 'bl' ? ['Calendar', 'Gigs, DJs and bookings', q(nas + '/events.html')] : null,
      ['Holidays', V === 'br' ? 'Holiday days left' : 'Days left and ask for time off', q(nas + '/holidays.html')],
      ['Questions', 'Ask instead of messaging the group', q(nas + '/questions.html')],
      ['Ideas', 'Post an idea for the pub', q(nas + '/ideas.html')],
      ["Who's who", 'Everyone here and the names they go by, including till logins', q(site + '/staff/')],   // 4 Dec 2026: one page per pub
      ['Trello board', "Today's on-shift jobs", V === 'br' ? 'https://trello.com/b/54a2a08e20dbba377fdd5498' : 'https://trello.com/b/54a2a0781d8c930f0225a1ca'],
      ['Lighting', 'Venue lights', q(nas + '/lights.html')],
      V === 'br' ? ['QLC+', 'Lighting desk', q(nas + '/qlc.html')] : null,
      V === 'br' ? ['Sound desk', 'Venue wifi only', 'http://192.168.0.24'] : null
    ].filter(Boolean);
  }
  // desktop: classic layout, with the staff pages listed in the sidebar instead of the old duplicate links
  function desktopSidebar() {
    if ($('h2-sidenav')) return;
    var main = $('nav-main'); if (!main) return;
    var link = function (name) { var a = [].slice.call(main.querySelectorAll('a')).filter(function (x) { return x.textContent.trim() === name; })[0]; return a ? a.getAttribute('href') : ''; };
    var keep = [['Checklists', link('Checklists')], ['Stock', link('Add to the order list')]].filter(function (k) { return k[1]; }).map(function (k) { return [k[0], '', k[1]]; });
    var V0 = (window.BOARD && BOARD.venue) || 'bl';
    // 3 Dec 2026: menu editor, report site, What's On boards etc. are on the Dashboard's Manager tools row, and Trello, Lighting, invoices in All pages
    // 3 Dec 2026: the Dashboard is a top tab (opening it here showed a squashed copy inside the Hub)
    var mgr = [['Manager&#8217;s pick', 'http://' + location.hostname + ':8114/board/who.html?venue=' + V0]].filter(function (k) { return k && k[1]; });
    // grouped (2 Dec 2026): Checklists, Stock and Toilets & refusals are the big tabs at the top, so they are not repeated here
    var GROUPS = [['Every shift', ['Rotas', 'Holidays', 'Calendar', 'Questions', 'Ideas', "Who's who"]],
                  ['Safety &amp; compliance', ['Compliance', 'Health and safety', 'Fridge temperatures', 'Kitchen', 'Lost property']],
                  ['Learning &amp; drinks', ['Cocktails', 'Drinks menu']]]   // Staff courses is inside Training now (4 Dec 2026);
    var TOPTABS = ['Toilets & refusals', 'Training'], MGRX = ['Trello board', 'Lighting', 'QLC+', 'Sound desk'], NEWK = { Questions: 'q', Ideas: 'i' };
    var pl = pagesList().filter(function (x) { return TOPTABS.indexOf(x[0]) < 0; });
    var used = {}, a1 = function (x) {
      return '<a href="' + x[2] + '"' + (/trello\.com|192\.168\.0\./.test(x[2]) ? ' target="_blank" rel="noopener"' : '') + (NEWK[x[0]] ? ' data-hpnew="' + NEWK[x[0]] + '"' : '') + '>' + x[0] + '</a>';
    };
    var html = GROUPS.map(function (g, gi) {
      var xs = pl.filter(function (x) { return g[1].indexOf(x[0]) >= 0; });
      if (gi === 0) xs = xs.concat(pl.filter(function (x) { return MGRX.indexOf(x[0]) < 0 && !GROUPS.some(function (h) { return h[1].indexOf(x[0]) >= 0; }); }));   // anything new lands in Every shift
      xs.forEach(function (x) { used[x[0]] = 1; });
      return xs.length || gi === 0 ? '<p class="navh">' + g[0] + '</p><nav class="nav">' + xs.map(a1).join('') + '</nav>' : '';
    }).join('');
    var mx = mgr.map(function (k) { return '<a href="' + k[1] + '">' + k[0] + '</a>'; });
    var mOpen = false; try { mOpen = localStorage.getItem('hub-mgr-open') === '1'; } catch (e) {}
    var block = document.createElement('div'); block.id = 'h2-sidenav';
    block.innerHTML = html + (mx.length ? '<details class="h2mgr"' + (mOpen ? ' open' : '') + '><summary class="navh">Managers</summary><nav class="nav">' + mx.join('') + '</nav></details>' : '');
    var dm = block.querySelector('details.h2mgr');
    if (dm) dm.addEventListener('toggle', function () { try { localStorage.setItem('hub-mgr-open', dm.open ? '1' : '0'); } catch (e) {} });
    if (!document.getElementById('h2mgr-css')) { var cs = document.createElement('style'); cs.id = 'h2mgr-css';
      cs.textContent = '#h2-sidenav .navh{margin-top:14px}#h2-sidenav details.h2mgr>summary{cursor:pointer;list-style:none}#h2-sidenav details.h2mgr>summary::-webkit-details-marker{display:none}#h2-sidenav details.h2mgr[open]>summary span{display:inline-block;transform:rotate(90deg)}';
      document.head.appendChild(cs); }
    main.parentNode.style.display = 'none';
    main.parentNode.parentNode.insertBefore(block, main.parentNode.nextSibling);
    document.body.classList.add('hub2-desk');
    if (window.HPNEW_RUN) window.HPNEW_RUN();
  }
  function pagesSection() {
    var s = $('sec-pages'); if (s) return s;
    var P = pagesList();
    s = document.createElement('section'); s.id = 'sec-pages';
    s.innerHTML = '<h2 class="sec-h">Staff pages</h2><div class="h2tiles">' + P.map(function (x) {
      var ext = /trello\.com|192\.168\.0\./.test(x[2]);
      return '<a class="h2tile" data-hpfull="1" href="' + x[2] + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><b>' + x[0] + '</b><span>' + x[1] + '</span></a>';
    }).join('') + '</div>';
    return s;
  }
  function arrange() {
    var stack = document.querySelector('.cols > .stack'); if (!stack || !$('attn') || !$('office')) return false;
    document.body.classList.add('hub2');
    var pages = pagesSection();
    // 1. To do now
    var todo = section('sec-todo', 'To do now');
    if (!todo.contains($('attn'))) { todo.appendChild($('attn')); todo.appendChild($('office')); }
    var dl = $('rota-names'); if (dl && dl.parentNode !== todo) todo.appendChild(dl);
    var note = document.querySelector('#sec-office > p.note'); if (note) todo.appendChild(note);
    // staff folder moves out of the sidebar
    var fold = section('sec-folders', 'Staff folder');
    if ($('folders') && $('folders').parentNode !== fold) {
      fold.appendChild($('folders'));
      var fn = document.querySelector('#c-folders > p.note'); if (fn) fold.appendChild(fn);
    }
    if (!$('folders') || !$('folders').children.length) fold.style.display = 'none'; else fold.style.display = '';
    var h = $('h-report'); if (h && !/^Last night/.test(h.textContent)) h.textContent = 'Last night · both pubs';
    var order = ['sec-todo', 'sec-heroes', 'sec-proud', 'sec-tonight', 'sec-eon', 'sec-shift', 'sec-report', 'sec-reviews', 'sec-snags', 'sec-folders', 'sec-wx', 'sec-news', 'sec-pages'];
    var prev = null;
    order.forEach(function (id) {
      var el = id === 'sec-todo' ? todo : id === 'sec-folders' ? fold : id === 'sec-pages' ? pages : $(id); if (!el) return;
      var want = prev ? prev.nextSibling : stack.firstChild;
      if (el.parentNode !== stack || el !== want) stack.insertBefore(el, want);
      prev = el;
    });
    var mh = document.querySelector('.masthead'); if (mh && prev && mh.previousSibling !== prev) stack.insertBefore(mh, prev.nextSibling);
    return true;
  }
  // last night: compact cards, tap to open (kept open across the page's own refreshes)
  function compactReport() {
    [].slice.call(document.querySelectorAll('#report .pub')).forEach(function (p, i) {
      var key = (p.className.match(/pub-(bl|br)/) || [])[1] || String(i);
      p.dataset.h2 = key;
      if (openPubs[key]) p.classList.add('h2open'); else p.classList.remove('h2open');
      [].slice.call(p.querySelectorAll('.pr')).forEach(function (r) {
        var t = (r.firstElementChild && r.firstElementChild.textContent || '').trim();
        if (/^(Signed off|Incidents)$/i.test(t)) r.classList.add('h2keep');
      });
      if (!p.querySelector('.h2tap')) { var tp = document.createElement('div'); tp.className = 'h2tap'; tp.textContent = 'Tap for staff, events, closing jobs and notes'; p.appendChild(tp); }
    });
  }
  // office messages: two lines each, tap to read it all
  function compactMsgs() {
    [].slice.call(document.querySelectorAll('#sec-todo .msg')).forEach(function (m) {
      if (openMsgs[m.id]) m.classList.add('h2open'); else m.classList.remove('h2open');
    });
    var off = $('office'), at = $('attn');
    var empty = off && !off.querySelector('.msg') && at && !at.querySelector('a.al:not(.todo)');
    var e = $('h2empty');
    if (empty && !e) { e = document.createElement('div'); e.id = 'h2empty'; e.className = 'h2empty'; e.textContent = 'Nothing to do right now.'; $('sec-todo').insertBefore(e, at); }
    if (!empty && e) e.remove();
  }
  document.addEventListener('click', function (ev) {
    if (!document.body.classList.contains('hub2')) return;
    if (ev.target.closest('button, a, input, textarea, select, label')) return;
    var p = ev.target.closest('#report .pub');
    if (p) { var k = p.dataset.h2; openPubs[k] = !openPubs[k]; p.classList.toggle('h2open', !!openPubs[k]); return; }
    var m = ev.target.closest('#sec-todo .msg');
    if (m) { openMsgs[m.id] = !openMsgs[m.id]; m.classList.toggle('h2open', !!openMsgs[m.id]); }
  });
  // the "Office · N actions" jump row now points at the list right below it
  // ── compliance reminders (fire alarm, emergency lighting, legionella, fire risk actions) from the Compliance page's sheet ──
  var COMPL_URL = 'https://script.google.com/macros/s/AKfycbzGitKoipTO-LeDPf3-cK9pkxfSlHqD_dTdcOQLMYlRmSmRmf6wNLBjfhIO_rC-wRPX/exec';
  var COMPL_RULES = { fire_alarm: ['Weekly fire alarm test', 7], em_light_month: ['Monthly emergency lighting test', 31], em_light_annual: ['Annual 3-hour emergency lighting test', 365],
    extinguisher_month: ['Monthly extinguisher check', 31], extinguisher_service: ['Annual extinguisher service', 365], alarm_service: ['Fire alarm service', 183],
    fire_drill: ['Fire drill', 183], legionella_flush: ['Weekly flush of little-used taps', 7], legionella_temp: ['Monthly water temperatures', 31],
    showerhead: ['Quarterly showerhead clean', 92], legionella_review: ['Annual legionella review', 365], fra_review: ['Annual fire risk assessment review', 365] };
  var compl = null, complAt = 0;
  var hsSum = null;
  function complLoad() {
    if (Date.now() - complAt < 30 * 60000) return; complAt = Date.now();
    var V = (window.BOARD && BOARD.venue) || 'bl';
    fetch('hs-summary-' + V + '.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (d) { hsSum = d && d.docs ? d : null; hsDraw(); }).catch(function () {});
    fetch(COMPL_URL + '?action=compliance&pub=' + V + '&t=' + Date.now()).then(function (r) { return r.json(); }).then(function (d) { compl = d && d.Checks ? d : null; complDraw(); hsDraw(); }).catch(function () {});
  }
  function complDraw() {
    var host = document.body.classList.contains('hub2') ? $('sec-todo') : $('sec-attn'); if (!host || !$('attn')) return;
    var box = $('h2-compl');
    if (!compl) { if (box) box.remove(); return; }
    var today = new Date(); today.setHours(12, 0, 0, 0);
    var items = [];
    // the pub's own check list (Compliance page, Overview tab, managers): checks_off switched off, checks_extra added (name | area | days)
    var cs = {}; (compl.Settings || []).forEach(function (x) { cs[x.Key] = String(x.Value || ''); });
    var off = (cs.checks_off || '').split('\n').map(function (x) { return x.trim(); });
    var rules = {}; Object.keys(COMPL_RULES).forEach(function (k) { if (off.indexOf(k) < 0) rules[k] = COMPL_RULES[k]; });
    (cs.checks_extra || '').split('\n').forEach(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }), d = parseInt(p[2], 10); if (p[0]) rules['custom:' + p[0]] = [p[0], d > 0 ? d : 30]; });
    Object.keys(rules).forEach(function (k) {
      var isC = k.indexOf('custom:') === 0;
      var last = compl.Checks.filter(function (c) { return isC ? (c.Type === 'custom' && String(c.Item).toLowerCase() === k.slice(7).toLowerCase()) : c.Type === k; }).map(function (c) { return String(c.Date); }).sort().pop();
      var due = last ? new Date(last + 'T12:00:00') : null; if (due) due.setDate(due.getDate() + rules[k][1]);
      if (!due || due < today) items.push([rules[k][0], last ? 'overdue' : 'not done yet']);
    });
    (compl.Actions || []).forEach(function (a) { if (a.Status !== 'Done' && a.Due && new Date(String(a.Due) + 'T12:00:00') < today) items.push(['Fire risk action: ' + (a.Action || a.Finding), 'overdue']); });
    // toilets: during the check hours, any toilet not checked within the interval (+15 min)
    var set = {}; (compl.Settings || []).forEach(function (x) { set[x.Key] = String(x.Value || ''); });
    var areas = (set.toilet_areas || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (!areas.length) areas = ['Ladies', 'Gents', 'Accessible'];
    var every = parseInt(set.toilet_every || '60', 10); if (!(every >= 15)) every = 60;
    var hm = String(set.toilet_hours || '16:00-03:00').match(/(\d{1,2}):?(\d{2})?\s*-\s*(\d{1,2}):?(\d{2})?/), h0 = hm ? +hm[1] * 60 + (+hm[2] || 0) : 960, h1 = hm ? +hm[3] * 60 + (+hm[4] || 0) : 180;
    var nowD = new Date(), tm = nowD.getHours() * 60 + nowD.getMinutes(), open = h0 <= h1 ? (tm >= h0 && tm < h1) : (tm >= h0 || tm < h1);
    if (open) {
      var lateT = areas.filter(function (ar) {
        var last = compl.Checks.filter(function (c) { return c.Type === 'toilet' && c.Item === ar; }).map(function (c) { var L = String(c['Logged at'] || ''); return new Date(L.length > 10 ? L : String(c.Date).slice(0, 10) + 'T' + String(c.Time || '00:00').slice(0, 5)).getTime() || 0; }).sort().pop();
        return !last || (Date.now() - last) / 60000 > every + 15;
      });
      if (lateT.length) items.unshift(['Toilet check (' + lateT.join(', ') + ')', 'due']);
    }
    (compl.Security || []).forEach(function (g) { if (g['SIA expiry'] && new Date(String(g['SIA expiry']) + 'T12:00:00') < today) items.push([g.Name + ' SIA licence expired', 'overdue']); });
    (compl.Documents || []).forEach(function (d) {
      var months = Number(d['Check months']) || 6, last = String(d['Last checked'] || '').slice(0, 10);
      var next = last ? new Date(last + 'T12:00:00') : null; if (next) next.setDate(next.getDate() + Math.round(months * 30.44));
      var exp = d.Expires ? new Date(String(d.Expires) + 'T12:00:00') : null;
      if (exp && exp < today) items.push([d.Name + ' (expired)', 'overdue']);
      else if (!next || next < today) items.push([d.Name + ' (check due)', 'overdue']);
    });
    var V = (window.BOARD && BOARD.venue) || 'bl', site = V === 'br' ? 'https://blackrose.hauntedpubs.co.uk' : 'https://banshee.hauntedpubs.co.uk';
    if (!items.length) { if (box) box.remove(); return; }
    var html = '<a class="al todo h2-compl-head" data-hpfull="1" href="' + site + '/compliance/"><i>Compliance</i><div>' + items.length + ' check' + (items.length === 1 ? '' : 's') + ' due: ' +
      items.slice(0, 4).map(function (x) { return x[0]; }).join(', ') + (items.length > 4 ? ' and ' + (items.length - 4) + ' more' : '') + '</div><span class="jump">Open ›</span></a>';
    if (!box) { box = document.createElement('div'); box.id = 'h2-compl'; box.className = 'sa'; }
    if (box.innerHTML !== html) box.innerHTML = html;
    var at = $('attn'); if (box.parentNode !== at.parentNode || box.previousSibling !== at) at.parentNode.insertBefore(box, at.nextSibling);
  }
  // health and safety library: policies to sign (missing, changed since signed, or over a year), gaps to fill in, staff yet to read the core policies
  function hsDraw() {
    var host = $('attn'), box = $('h2-hs'); if (!host) return;
    if (!hsSum) { if (box) box.remove(); return; }
    var items = [], sig = compl && compl.Signatures, yearAgo = Date.now() - 365 * 864e5;
    if (sig) {
      var toSign = hsSum.docs.filter(function (d) {
        var s = sig.filter(function (x) { return x.Doc === d.id; }).sort(function (a, b) { return String(a['Signed at']).localeCompare(String(b['Signed at'])); }).pop();
        return !s || s.Version !== d.ver || new Date(String(s['Signed at']).slice(0, 10) + 'T12:00:00').getTime() < yearAgo;
      });
      if (toSign.length) items.push(toSign.length + ' polic' + (toSign.length === 1 ? 'y' : 'ies') + ' to sign');
    }
    var gaps = hsSum.docs.filter(function (d) { return d.fill > 0; });
    if (gaps.length) items.push(gaps.length + ' with gaps to fill in (' + gaps.slice(0, 2).map(function (d) { return d.title; }).join(', ') + (gaps.length > 2 ? '…' : '') + ')');
    if (compl && compl.Training && hsSum.staff && hsSum.staff.length) {
      var core = hsSum.docs.filter(function (d) { return d.core; });
      var behind = hsSum.staff.filter(function (n) {
        return core.some(function (d) { return !compl.Training.some(function (t) { return String(t.Staff).toLowerCase() === n.toLowerCase() && t.Course === 'Read: ' + d.title && new Date(String(t.Date) + 'T12:00:00').getTime() >= yearAgo; }); });
      });
      if (behind.length) items.push(behind.length + ' staff still to read the core policies (' + behind.slice(0, 3).join(', ') + (behind.length > 3 ? '…' : '') + ')');
    }
    if (!items.length) { if (box) box.remove(); return; }
    var V = (window.BOARD && BOARD.venue) || 'bl';
    var nas = 'http://' + (/^(192\.168\.1\.40|100\.90\.189\.89|eddrock79nas)/i.test(location.hostname) ? location.hostname : '100.90.189.89') + ':' + (V === 'br' ? '8102' : '8101');
    var html = '<a class="al todo h2-compl-head" data-hpfull="1" href="' + nas + '/hs.html"><i>Health and safety</i><div>' + items.join(' · ') + '</div><span class="jump">Open ›</span></a>';
    if (!box) { box = document.createElement('div'); box.id = 'h2-hs'; box.className = 'sa'; }
    if (box.innerHTML !== html) box.innerHTML = html;
    var after = $('h2-compl') || host; if (box.parentNode !== after.parentNode || box.previousSibling !== after) after.parentNode.insertBefore(box, after.nextSibling);
  }
  function tick() {
    complLoad();
    if (!IPAD) { desktopSidebar(); complDraw(); hsDraw(); return; }
    if (arrange()) { compactReport(); compactMsgs(); complDraw(); hsDraw(); }
  }
  var busy = false;
  function soon() { if (busy) return; busy = true; setTimeout(function () { busy = false; tick(); }, 60); }
  function go() { tick(); new MutationObserver(soon).observe(document.querySelector('.main') || document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
