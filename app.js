/* نور — قرآن وأذكار */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var THEMES = [
    { id: 'light',    name: 'فاتح',      note: 'أبيض وأخضر', swatch: 'linear-gradient(135deg,#fbf8f1 50%,#0e7a43 50%)' },
    { id: 'darkgreen',name: 'كحلي غامق', note: 'غامق ومريح',  swatch: 'linear-gradient(135deg,#07271a 50%,#3fbf7f 50%)' },
    { id: 'charcoal', name: 'فحمي',      note: 'رمادي غامق',  swatch: 'linear-gradient(135deg,#151816 50%,#57c98c 50%)' },
    { id: 'sand',     name: 'رملي',      note: 'بيج وذهبي',   swatch: 'linear-gradient(135deg,#fdf8ee 50%,#b0873a 50%)' }
  ];
  var PRAYERS = [
    { k: 'Fajr', ar: 'الفجر' }, { k: 'Sunrise', ar: 'الشروق' }, { k: 'Dhuhr', ar: 'الظهر' },
    { k: 'Asr', ar: 'العصر' }, { k: 'Maghrib', ar: 'المغرب' }, { k: 'Isha', ar: 'العشاء' }
  ];
  var METHOD_NOTE = 'طريقة الحساب: الهيئة المصرية العامة للمساحة (Aladhan)';
  var RADIO = [
    { id: 'cairo', name: 'إذاعة القرآن الكريم', sub: 'تلاوات وبرامج على مدار اليوم', city: 'بث مباشر من القاهرة',
      urls: ['https://n02.radiojar.com/8s5u5tpdtwzuv', 'https://n0b.radiojar.com/8s5u5tpdtwzuv', 'https://n11.radiojar.com/8s5u5tpdtwzuv'] },
    { id: 'tarateel', name: 'إذاعة الترتيل', sub: 'تلاوات متواصلة على مدار اليوم', city: 'بث مباشر',
      urls: ['https://qurango.net/radio/tarateel'] },
    { id: 'tafseer', name: 'إذاعة التفسير', sub: 'تفسير متواصل للقرآن الكريم', city: 'بث مباشر',
      urls: ['https://qurango.net/radio/tafseer'] }
  ];
  /* ---------- التفسير: الأنواع ---------- */
  /* كل تفسير هنا اتقاس على ٦٢٣٦ آية. اللي كان فيه فراغات في مصدره اتسّد من نسخة تانية
     لنفس الكتاب (fb)، واللي فضل ناقص اتشال من القائمة بدل ما يبان فاضي. */
  var TAFSIRS = [
    { key: 'muyassar',  name: 'التفسير الميسر',          src: 'ac', ed: 'ar.muyassar', srcName: 'Al Quran Cloud' },
    { key: 'jalalayn',  name: 'تفسير الجلالين',          src: 'ac', ed: 'ar.jalalayn', srcName: 'Al Quran Cloud' },
    { key: 'baghawi',   name: 'تفسير البغوي',            src: 'ac', ed: 'ar.baghawi',  srcName: 'Al Quran Cloud' },
    { key: 'qurtubi',   name: 'تفسير القرطبي',           src: 'qc', id: 90, srcName: 'Quran.com' },
    { key: 'wasit',     name: 'التفسير الوسيط (طنطاوي)', src: 'qc', id: 93, srcName: 'Quran.com' },
    { key: 'ibnkathir', name: 'تفسير ابن كثير',          src: 'qc', id: 14, srcName: 'Quran.com', fb: 'ar-tafsir-ibn-kathir' },
    { key: 'tabari',    name: 'تفسير الطبري',            src: 'qc', id: 15, srcName: 'Quran.com', fb: 'ar-tafsir-al-tabari' }
  ];
  function tafsirIdx() {
    var k = store('noor-tafsir');
    for (var i = 0; i < TAFSIRS.length; i++) if (TAFSIRS[i].key === k) return i;
    return 0;
  }
  var tafMem = {};
  function cleanTafsir(raw) {
    return String(raw || '')
      .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n')
      .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/\n{3,}/g, '\n\n').trim();
  }
  function saveTafDisk(lsKey, a, txt) {
    try {
      if (txt.length > 60000) return;
      var d = store(lsKey) || {};
      d[a] = txt;
      store(lsKey, d);
      var keys = (store('noor-taf-keys') || []).filter(function (x) { return x !== lsKey; });
      keys.unshift(lsKey);
      while (keys.length > 6) { var drop = keys.pop(); try { localStorage.removeItem(drop); } catch (e) {} }
      store('noor-taf-keys', keys);
    } catch (e) {}
  }
  function fetchTafsir(s, a, ed) {
    var k = s + '|' + ed.key + '|' + a;
    if (tafMem[k] !== undefined) return Promise.resolve(tafMem[k]);
    var lsKey = 'noor-taf-' + ed.key + '-' + s;
    var disk = store(lsKey);
    if (disk && disk[a] !== undefined) { tafMem[k] = disk[a]; return Promise.resolve(disk[a]); }
    var url = ed.src === 'ac'
      ? 'https://api.alquran.cloud/v1/ayah/' + s + ':' + a + '/' + ed.ed
      : 'https://api.quran.com/api/v4/tafsirs/' + ed.id + '/by_ayah/' + s + ':' + a;
    /* بنستخدم fetch مباشرة مش api() عشان آية ناقصة في المصدر ماتخليش التطبيق يفتكر إنه أوفلاين */
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var raw = !j ? '' : (ed.src === 'ac' ? ((j.data && j.data.text) || '') : ((j.tafsir && j.tafsir.text) || ''));
      var txt = cleanTafsir(raw);
      if (txt) return finishTafsir(k, lsKey, a, txt, false, ed);
      if (!ed.fb) return finishTafsir(k, lsKey, a, '', false, ed);
      return fetchTafsirBackup(s, a, ed).then(function (t2) { return finishTafsir(k, lsKey, a, t2, true, ed); });
    });
  }
  function finishTafsir(k, lsKey, a, txt, fromBackup, ed) {
    tafMem[k] = txt;
    tafMem[k + '|src'] = fromBackup ? (ed.srcName + ' + tafsir_api') : ed.srcName;
    if (txt) saveTafDisk(lsKey, a, txt);
    return txt;
  }
  /* نسخة تانية لنفس الكتاب، بتغطي الآيات اللي المصدر الأول مافيهوش نصها */
  function fetchTafsirBackup(s, a, ed) {
    var u = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/' + ed.fb + '/' + s + '/' + a + '.json';
    return fetch(u, { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return cleanTafsir((j && j.text) || ''); })
      .catch(function () { return ''; });
  }

  /* ---------- صوت الكلمة ---------- */
  var AR_LET = /[ء-غف-يٱ-ۓۺ-ۿ]/;
  var AR_DIAC = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
  function normAr(t) {
    return String(t).replace(AR_DIAC, '').replace(/[آأإٱ]/g, 'ا');
  }
  function pad3(n) { n = String(n); while (n.length < 3) n = '0' + n; return n; }
  function wordUrl(s, a, w) { return 'https://audio.qurancdn.com/wbw/' + pad3(s) + '_' + pad3(a) + '_' + pad3(w) + '.mp3'; }
  var wAudio = null, wTimer = null, wOn = null;
  function playWord(el) {
    if (!wAudio) { wAudio = new Audio(); wAudio.preload = 'auto'; }
    if (qAudio && !qAudio.paused) { try { qAudio.pause(); } catch (e) {} if (typeof syncPlayer === 'function') syncPlayer(); }
    if (wOn && wOn !== el) wOn.classList.remove('is-word-on');
    wOn = el;
    el.classList.add('is-word-on');
    clearTimeout(wTimer);
    wTimer = setTimeout(function () { el.classList.remove('is-word-on'); }, 3000);
    wAudio.onended = wAudio.onerror = function () {
      clearTimeout(wTimer);
      el.classList.remove('is-word-on');
    };
    try { wAudio.pause(); } catch (e) {}
    wAudio.src = wordUrl(+el.getAttribute('data-s'), +el.getAttribute('data-a'), +el.getAttribute('data-w'));
    var pr = wAudio.play();
    if (pr && pr.catch) pr.catch(function () { el.classList.remove('is-word-on'); });
  }
  function ayahWords(s, a, text) {
    var toks = String(text).split(/\s+/).filter(Boolean);
    if (s !== 1 && s !== 9 && a === 1 && toks.length > 4 &&
        normAr(toks.slice(0, 4).join(' ')) === normAr(BASMALA)) toks = toks.slice(4);
    var out = '', wi = 0;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (!AR_LET.test(t)) { out += '<span class="qn-wm">' + esc(t) + '</span> '; continue; }
      if (t === 'إِلْ' && toks[i + 1] === 'يَاسِينَ') { t = t + ' ' + toks[i + 1]; i++; }
      wi++;
      out += '<span class="qn-w" data-s="' + s + '" data-a="' + a + '" data-w="' + wi + '">' + esc(t) + '</span> ';
    }
    return out;
  }

  /* ---------- الآيات المحفوظة ---------- */
  function savedList() { var v = store('noor-saved'); return Array.isArray(v) ? v : []; }
  function isSaved(s, a) {
    return savedList().some(function (x) { return x.s === s && x.a === a; });
  }
  function markAyah(s, a, on) {
    var cur = parseInt((location.hash.split('/')[2] || '0'), 10);
    if (cur !== s) return;
    var el = document.querySelector('#qMushaf .qn-v[data-a="' + a + '"]');
    if (el) el.classList[on ? 'add' : 'remove']('is-saved');
  }
  function toggleSave(s, a, txt) {
    if (isSaved(s, a)) {
      store('noor-saved', savedList().filter(function (x) { return !(x.s === s && x.a === a); }));
      markAyah(s, a, false);
      return false;
    }
    var list = savedList().filter(function (x) { return !(x.s === s && x.a === a); });
    list.unshift({ s: s, a: a, t: String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 140), at: Date.now() });
    store('noor-saved', list);
    markAyah(s, a, true);
    return true;
  }

  var ICONS = {
    quran: '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h7M8 11h7M8 15h5"/>',
    radio: '<circle cx="12" cy="12" r="2.5"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15"/>',
    beads: '<circle cx="12" cy="5" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="5" cy="12" r="2"/><path d="M12 7v10M7 12h10"/>',
    dua: '<path d="M12 20s-7-4.6-7-9.4A4 4 0 0 1 12 7a4 4 0 0 1 7 3.6C19 15.4 12 20 12 20Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
    book: '<path d="M4 19V6a2 2 0 0 1 2-2h5v17H6a2 2 0 0 1-2-2Z"/><path d="M20 19V6a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 0 2-2Z"/>',
    down: '<path d="M12 4v10m0 0 4-4m-4 4-4-4M5 19h14"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    chev: '<path d="M15 6l-6 6 6 6"/>',
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    reset: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.6"/>',
    replay: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><text x="12" y="16" font-size="7" text-anchor="middle" fill="currentColor" stroke="none" font-family="Tajawal,sans-serif">10</text>',
    fwd: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/><text x="12" y="16" font-size="7" text-anchor="middle" fill="currentColor" stroke="none" font-family="Tajawal,sans-serif">10</text>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bookmark: '<path d="M6 4h12v17l-6-4.2L6 21z"/>',
    scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M10 8h5M10 12h5"/>',
    shelf: '<path d="M4 5h4.5v15H4zM10.5 5H15v15h-4.5z"/><path d="M18.6 6.4 21 19.4l-2.4.5"/>',
    check: '<path d="M4.5 12.5 9 17 19.5 6.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
};

  /* ---------- helpers ---------- */
  function ico(n, cls) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + (ICONS[n] || '') + '</svg>'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function store(key, val) {
    try {
      if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
    return null;
  }
  function api(url, ms) {
    return new Promise(function (resolve, reject) {
      var ctl = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); reject(new Error('timeout')); }, ms || 12000);
      fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (j) { clearTimeout(t); resolve(j); })
        .catch(function (e) { clearTimeout(t); netFail(); reject(e); });
    });
  }
  function loading(msg) { return '<div class="bx-loading"><span class="bx-spin"></span>' + esc(msg || 'بيجيب البيانات…') + '</div>'; }
  function fail(msg) { return '<div class="bx-empty"><b>مش قادر أجيب البيانات</b>' + esc(msg || 'اتأكد من الاتصال وجرّب تاني.') + '</div>'; }
  function notFound() {
    app.innerHTML = viewBar('الصفحة مش موجودة', 'الرابط ده مبقاش في التطبيق') +
      '<div class="bx-empty"><b>مفيش صفحة بالرابط ده</b>' +
      '<span>ارجع للرئيسية واختار من الكروت.</span>' +
      '<a class="bx-btn" href="#/" style="margin-top:14px">الرئيسية</a></div>';
  }

  function gregDate(d) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d); }
    catch (e) { return d.toDateString(); }
  }
  function viewBar(title, sub) {
    return '<div class="bx-viewbar"><button class="bx-back" type="button" data-back aria-label="رجوع">' + ico('back') + '</button>' +
      '<div><h1>' + esc(title) + '</h1>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>';
  }

  /* ---------- theme ---------- */
  function currentTheme() { var t = store('noor-theme'); return t && THEMES.some(function (x) { return x.id === t; }) ? t : 'light'; }
  function applyTheme(id) {
    document.documentElement.setAttribute('data-theme', id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', id === 'light' || id === 'sand' ? '#0a4d30' : '#07271a');
    store('noor-theme', id);
  }

  /* ---------- city + location ---------- */
  function currentCity() {
    var c = store('noor-city');
    return (c && typeof c.lat === 'number') ? c : DATA.cities[0];
  }
  function setCity(c) { store('noor-city', c); }
  function cityLabel(c) { return (c.g && c.g !== c.n) ? c.n + '، ' + c.g : c.n; }
  function haversine(a1, o1, a2, o2) {
    var R = 6371, dLat = (a2 - a1) * Math.PI / 180, dLon = (o2 - o1) * Math.PI / 180;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function nearestCity(lat, lng) {
    var best = DATA.cities[0], bd = 1e9;
    DATA.cities.forEach(function (c) {
      var d = haversine(lat, lng, c.lat, c.lng);
      if (d < bd) { bd = d; best = c; }
    });
    return { city: best, km: bd };
  }
  /* يرجع {ok:true, city} أو {ok:false, reason} */
  function detectLocation() {
    return new Promise(function (resolve) {
      if (!navigator.geolocation) return resolve({ ok: false, reason: 'unavailable' });
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = +pos.coords.latitude.toFixed(4), lng = +pos.coords.longitude.toFixed(4);
        var near = nearestCity(lat, lng);
        var base = { n: near.city.n, g: near.city.g, lat: lat, lng: lng, detected: true, km: Math.round(near.km) };
        api('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lng + '&localityLanguage=ar', 8000)
          .then(function (j) {
            var name = (j.city || j.locality || '').trim();
            var gov = (j.principalSubdivision || '').replace(/^محافظة\s*/, '').trim();
            if (name) base.n = name;
            if (gov) base.g = gov;
            resolve({ ok: true, city: base });
          })
          .catch(function () { resolve({ ok: true, city: base, noName: true }); });
      }, function (err) {
        resolve({ ok: false, reason: (err && err.code === 1) ? 'denied' : 'unavailable' });
      }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 });
    });
  }

  /* ---------- توقيت القاهرة ---------- */
  /* المواقيت اللي بنعرضها مواقيت القاهرة/المدينة المختارة، فأي حساب للتاريخ أو للعدّ التنازلي
     لازم يكون بتوقيت القاهرة — مش بساعة الجهاز — عشان يبقى صح على أي جهاز مضبوط على توقيت تاني. */
  var CAIRO_TZ = 'Africa/Cairo';
  function tzParts(ms, tz) {
    var dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    var o = {}, parts = dtf.formatToParts(new Date(ms));
    for (var i = 0; i < parts.length; i++) { if (parts[i].type !== 'literal') o[parts[i].type] = parts[i].value; }
    var hh = parseInt(o.hour, 10); if (hh === 24) hh = 0;
    return { y: parseInt(o.year, 10), m: parseInt(o.month, 10), d: parseInt(o.day, 10), hh: hh, mm: parseInt(o.minute, 10), ss: parseInt(o.second, 10) };
  }
  /* فرق التوقيت (بالملي ثانية) بين توقيت المنطقة والـUTC في اللحظة دي */
  function tzOffset(ms, tz) {
    var p = tzParts(ms, tz);
    return Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss) - Math.floor(ms / 1000) * 1000;
  }
  /* اللحظة الحقيقية (UTC ms) لساعة حيطة معينة في منطقة معينة — بتراعي التوقيت الصيفي */
  function tzInstant(y, m, d, hh, mi, tz) {
    var guess = Date.UTC(y, m - 1, d, hh, mi, 0), off = tzOffset(guess, tz), t = guess - off, off2 = tzOffset(t, tz);
    if (off2 !== off) t = guess - off2;
    return t;
  }
  function cairoNow(ms) { return tzParts(ms === undefined || ms === null ? Date.now() : ms, CAIRO_TZ); }
  /* رقم اليوم التقويمي بتوقيت القاهرة — بيخلي فرق الأيام بين تاريخين مايتأثرش بالساعة ولا بالتوقيت الصيفي */
  function cairoDayNum(ms) { var p = cairoNow(ms); return Date.UTC(p.y, p.m - 1, p.d); }
  /* تاريخ النهارده بتوقيت القاهرة، كـDate محلي للعرض بس */
  function cairoToday() { var p = cairoNow(); return new Date(p.y, p.m - 1, p.d, 12, 0, 0); }

  /* ---------- prayer times ---------- */
  function dkey(d) { var p = cairoNow(d.getTime()); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function getTimings(d) {
    var c = currentCity(), cp = cairoNow(d.getTime()), key = 'noor-pt|' + c.lat + ',' + c.lng + '|' + dkey(d), hit = store(key);
    if (hit) return Promise.resolve(hit);
    var ds = pad(cp.d) + '-' + pad(cp.m) + '-' + cp.y;
    var url = 'https://api.aladhan.com/v1/timings/' + ds + '?latitude=' + c.lat + '&longitude=' + c.lng + '&method=5';
    return api(url).then(function (j) {
      var dd = j.data;
      var mon = String(dd.date.hijri.month.ar).replace(/[\u064B-\u0652\u0670]/g, '');
      var out = { timings: {}, hijri: dd.date.hijri.day + ' ' + mon + ' ' + dd.date.hijri.year + ' هـ' };
      PRAYERS.forEach(function (p) { out.timings[p.k] = dd.timings[p.k].slice(0, 5); });
      store(key, out);
      return out;
    });
  }
  /* لحظة الصلاة الحقيقية: ساعة الحيطة دي بتوقيت القاهرة في اليوم المطلوب */
  function timeToday(hhmm, dayOffset, nowMs) {
    var p = hhmm.split(':'), c = cairoNow(nowMs), base = new Date(Date.UTC(c.y, c.m - 1, c.d));
    base.setUTCDate(base.getUTCDate() + (dayOffset || 0));
    return new Date(tzInstant(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(),
      parseInt(p[0], 10), parseInt(p[1], 10), CAIRO_TZ));
  }

  var tickTimer = null, nextInfo = null;
  function startTicker() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    var box = document.getElementById('bxCount');
    if (!box) return;
    tickTimer = setInterval(function () {
      if (!nextInfo) return;
      var diff = nextInfo.at - Date.now();
      if (diff <= 0) { clearInterval(tickTimer); tickTimer = null; home(); return; }
      var s = Math.floor(diff / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
      var groups = [[pad(h), 'ساعة'], [pad(m), 'دقيقة'], [pad(s % 60), 'ثانية']];
      box.innerHTML = groups.map(function (g, i) {
        return '<span class="g"><b>' + g[0] + '</b><span>' + g[1] + '</span></span>' + (i < 2 ? '<i class="bx-sep">:</i>' : '');
      }).join('');
    }, 1000);
  }

  /* ---------- home ---------- */
  function home() {
    var city = currentCity();
    var html = '';
    html += '<section class="bx-orn">' +
      '<span class="bx-orn-bg" aria-hidden="true"></span>' +
      '<span class="bx-orn-emblem" aria-hidden="true"><img src="mark.png" alt=""></span>' +
      '<h1 class="bx-orn-name">بصمة خير</h1>' +
      '<p class="bx-orn-tag">قرآنك وأذكارك… في جيبك</p>' +
      '<p class="bx-orn-desc">مصحف كامل بالرسم العثماني وتفسيره، ١٧٤ قاري، أذكار ومواقيت الصلاة — في تطبيق واحد.</p>' +
      '</section>';
    html += '<section class="bx-hero">' +
      '<p class="bx-hero-label" id="heroLabel">الصلاة الجاية</p>' +
      '<div class="bx-count" id="bxCount"><span class="g"><b>--</b><span>ساعة</span></span></div>' +
      '<p class="bx-hero-sub" id="heroSub">بحسب مواقيت ' + esc(city.n) + '</p>' +
      '<a class="bx-pill" href="#/times">' + ico('pin') + '<span id="heroCity">' + esc(cityLabel(city)) + '</span></a>' +
      '<p class="bx-hero-note" id="heroGeo">' + (city.detected ? 'موقعك الحالي' : 'مدينة مختارة — دوس تغيّرها') + '</p>' +
      '</section>';
    html += '<div class="bx-strip" id="bxStrip">' + PRAYERS.map(function (p) {
      return '<div data-p="' + p.k + '"><b>--:--</b><span>' + p.ar + '</span></div>';
    }).join('') + '</div>';
    html += '<p class="bx-dateline" id="bxDate">' + gregDate(cairoToday()) + '</p>';
    html += dailyCard();
    html += rmCard();
    html += '<div class="bx-secttl"><h2>الوصول السريع</h2></div>';
    html += '<nav class="bx-grid">' + [
      { href: '#/quran', icon: 'quran', title: 'القرآن', sub: 'قراءة وسماع' },
      { href: '#/radio', icon: 'radio', title: 'الإذاعة', sub: 'بث مباشر' },
      { href: '#/adhkar', icon: 'moon', title: 'الأذكار', sub: 'نص' },
      { href: '#/duas', icon: 'dua', title: 'الأدعية', sub: 'من القرآن' },
      { href: '#/times', icon: 'clock', title: 'المواقيت', sub: 'مواقيت اليوم' },
      { href: '#/tasbih', icon: 'beads', title: 'السبحة', sub: 'عدّ التسبيح' },
      { href: '#/saved', icon: 'bookmark', title: 'المحفوظات', sub: 'آياتك المحفوظة' },
      { href: '#/hadith', icon: 'scroll', title: 'الأحاديث', sub: 'أبواب وأحاديث' },
      { href: '#/library', icon: 'shelf', title: 'مكتبتي', sub: 'المحفوظ من الآيات والأحاديث' },
      { href: '#/tajweed', icon: 'scroll', title: 'التجويد', sub: 'أحكام بأمثلة' },
      { href: '#/explore', icon: 'pin', title: 'استكشف', sub: 'آيات وأقسام' },
      { href: '#/games', icon: 'beads', title: 'اختبر حفظك', sub: 'أسئلة من المصحف' },
      { href: '#/khatma', icon: 'book', title: 'الختمة', sub: khSub() },
      { href: '#/sources', icon: 'info', title: 'المصادر', sub: 'مصدر كل محتوى' },
      { href: '#/install', icon: 'down', title: 'تثبيت التطبيق', sub: 'على الشاشة' }
    ].map(function (c) {
      return '<a class="bx-card" href="' + c.href + '"><span class="bx-card-ico">' + ico(c.icon) + '</span><b>' + esc(c.title) + '</b><span>' + esc(c.sub) + '</span></a>';
    }).join('') + '</nav>';
    app.innerHTML = html;

    if (!store('noor-city') && !store('noor-geo-asked')) {
      store('noor-geo-asked', true);
      var hg = document.getElementById('heroGeo');
      if (hg) hg.textContent = 'بحدد موقعك…';
      detectLocation().then(function (r) {
        if (r.ok) { setCity(r.city); home(); }
        else {
          var el = document.getElementById('heroGeo');
          if (el) el.textContent = 'مقدرناش نحدد موقعك — المواقيت لمدينة ' + currentCity().n;
        }
      });
    }

    getTimings(new Date()).then(function (today) {
      var strip = document.getElementById('bxStrip');
      if (!strip) return;
      PRAYERS.forEach(function (p) {
        var cell = strip.querySelector('[data-p="' + p.k + '"]');
        if (cell) cell.querySelector('b').textContent = to12(today.timings[p.k]);
      });
      var dateEl = document.getElementById('bxDate');
      if (dateEl) dateEl.innerHTML = '<b>' + gregDate(cairoToday()) + '</b> · ' + esc(today.hijri);
      var now = Date.now(), next = null;
      PRAYERS.forEach(function (p) {
        if (p.k === 'Sunrise') return;
        var at = timeToday(today.timings[p.k], 0).getTime();
        if (at > now && (!next || at < next.at)) next = { key: p.k, ar: p.ar, at: at };
      });
      function paint(info, tomorrowLabel) {
        nextInfo = info;
        var lbl = document.getElementById('heroLabel');
        var sub = document.getElementById('heroSub');
        if (lbl) lbl.textContent = 'الصلاة الجاية';
        if (sub) sub.innerHTML = '<b>' + esc(info.ar) + (tomorrowLabel ? ' (غدًا)' : '') + '</b> ' + to12(info.hhmm) + ' · يتبقى';
        var cell = document.querySelector('.bx-strip div.is-next');
        if (cell) cell.classList.remove('is-next');
        var c2 = document.querySelector('.bx-strip [data-p="' + info.key + '"]');
        if (c2) c2.classList.add('is-next');
        startTicker();
        if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
        startTicker();
      }
      if (next) {
        paint({ key: next.key, ar: next.ar, at: next.at, hhmm: today.timings[next.key] });
      } else {
        getTimings(new Date(Date.now() + 86400000)).then(function (tom) {
          paint({ key: 'Fajr', ar: 'الفجر', at: timeToday(tom.timings.Fajr, 1).getTime(), hhmm: tom.timings.Fajr }, true);
        }).catch(function () {});
      }
    }).catch(function () {
      var strip = document.getElementById('bxStrip');
      if (strip) strip.insertAdjacentHTML('afterend', '<p class="bx-note warn" style="margin-top:12px">مش قادر أجيب المواقيت دلوقتي. اتأكد من الاتصال، أو افتح صفحة المواقيت وجرّب تاني.</p>');
    });
  }
  function ayahLabel(n) {
    if (n === 1) return 'آية واحدة';
    if (n === 2) return 'آيتان';
    if (n >= 3 && n <= 10) return n + ' آيات';
    return n + ' آية';
  }
  function to12(hhmm) {
    if (!hhmm) return '--:--';
    var p = hhmm.split(':'), h = parseInt(p[0], 10), m = p[1];
    var suffix = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + m + ' ' + suffix;
  }

  /* ---------- times ---------- */
  function timesView() {
    var city = currentCity();
    var html = viewBar('مواقيت الصلاة', cityLabel(city) + ' · ' + METHOD_NOTE);
    html += '<div class="bx-panel">' +
      '<p class="bx-geo" id="geoStatus">' + (city.detected ? 'موقعك الحالي: ' : 'المواقيت لمدينة مختارة: ') +
      '<b>' + esc(cityLabel(city)) + '</b></p>' +
      '<button class="bx-btn ghost sm" type="button" id="geoBtn" style="margin-top:10px">' + ico('pin') + ' حدّد موقعي تلقائيًا</button>' +
      '<p class="bx-note warn" id="geoNote" hidden style="margin-top:10px"></p>' +
      '</div>';
    html += '<div id="timesBody">' + loading('بيجيب المواقيت…') + '</div>';
    html += offlineNote('المواقيت بتيجي من Aladhan — لو مش محفوظة على جهازك من قبل، محتاجة نت مرة واحدة.');
    html += '<div class="bx-secttl" style="margin-top:20px"><h2>المدن والمحافظات</h2></div>';
    html += '<div class="bx-field"><input class="bx-input" id="citySearch" placeholder="اكتب اسم المدينة أو المحافظة…" autocomplete="off"></div>';
    html += '<div id="cityList"></div>';
    html += '<p class="bx-note" style="margin-top:12px">' + esc(METHOD_NOTE) + ' — المواقيت بتوقيت المدينة المختارة، وبتتحفظ على الجهاز بعد أول تحميل.</p>';
    app.innerHTML = html;

    getTimings(new Date()).then(function (t) {
      var body = document.getElementById('timesBody');
      if (!body) return;
      body.innerHTML = '<p class="bx-dateline" style="margin:0 0 10px"><b>' + gregDate(cairoToday()) + '</b> · ' + esc(t.hijri) + '</p>' +
        '<div class="bx-list">' + PRAYERS.map(function (p) {
          return '<div class="bx-row"><span class="bx-row-num">' + ico(p.k === 'Sunrise' ? 'clock' : 'moon') + '</span>' +
            '<span class="bx-row-main"><b>' + p.ar + '</b></span>' +
            '<span style="font-weight:800;font-variant-numeric:tabular-nums">' + to12(t.timings[p.k]) + '</span></div>';
        }).join('') + '</div>';
    }).catch(function (e) {
      var body = document.getElementById('timesBody');
      if (body) body.innerHTML = fail('المواقيت جاية من Aladhan، والطلب فشل (' + esc(e.message) + ').');
    });

    function renderCities(filter) {
      var box = document.getElementById('cityList');
      if (!box) return;
      var q = (filter || '').trim();
      var groups = {}, keys = [];
      DATA.cities.forEach(function (c) {
        if (q && c.n.indexOf(q) === -1 && c.g.indexOf(q) === -1) return;
        if (!groups[c.g]) { groups[c.g] = []; keys.push(c.g); }
        groups[c.g].push(c);
      });
      if (!keys.length) { box.innerHTML = '<div class="bx-empty"><b>مفيش نتيجة</b>جرّب اسم مدينة أو محافظة تاني.</div>'; return; }
      var cur = currentCity();
      box.innerHTML = keys.map(function (g) {
        return '<div class="bx-gov"><h3>' + esc(g) + '</h3><div class="bx-chips">' + groups[g].map(function (c) {
          var sel = (c.n === cur.n && c.g === cur.g);
          return '<button class="qn-chip" type="button" data-city="' + esc(c.n) + '|' + esc(c.g) + '" aria-pressed="' + sel + '">' + esc(c.n) + '</button>';
        }).join('') + '</div></div>';
      }).join('');
      [].forEach.call(box.querySelectorAll('[data-city]'), function (b) {
        b.addEventListener('click', function () {
          var parts = b.getAttribute('data-city').split('|');
          var c = DATA.cities.filter(function (x) { return x.n === parts[0] && x.g === parts[1]; })[0];
          if (c) { setCity({ n: c.n, g: c.g, lat: c.lat, lng: c.lng }); timesView(); }
        });
      });
    }
    renderCities('');
    var cs = document.getElementById('citySearch');
    if (cs) cs.addEventListener('input', function () { renderCities(cs.value); });

    var geo = document.getElementById('geoBtn');
    if (geo) geo.addEventListener('click', function () {
      geo.textContent = 'بحدد موقعك…';
      detectLocation().then(function (r) {
        if (r.ok) { setCity(r.city); timesView(); return; }
        geo.innerHTML = ico('pin') + ' حدّد موقعي تلقائيًا';
        var n = document.getElementById('geoNote');
        if (n) {
          n.hidden = false;
          n.textContent = (r.reason === 'denied'
            ? 'إذن الموقع مرفوض، فالمواقيت اللي فوق لمدينة '
            : 'مش قادر أحدد موقعك دلوقتي، فالمواقيت اللي فوق لمدينة ') + currentCity().n +
            '. اختار مدينتك من القائمة تحت، وهتتحفظ.';
        }
      });
    });
  }

  /* ---------- quran ---------- */
  var surahCache = {};
  var QFONTS = [
    { id: 'uthmani', name: 'عثماني', css: "'Amiri Quran','Amiri',serif" },
    { id: 'naskh', name: 'نسخ', css: "'Noto Naskh Arabic','Amiri',serif" },
    { id: 'amiri', name: 'أميري', css: "'Amiri',serif" }
  ];
  var ORD = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر',
    'الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر','التاسع عشر','العشرون',
    'الحادي والعشرون','الثاني والعشرون','الثالث والعشرون','الرابع والعشرون','الخامس والعشرون','السادس والعشرون','السابع والعشرون','الثامن والعشرون','التاسع والعشرون','الثلاثون',
    'الحادي والثلاثون','الثاني والثلاثون','الثالث والثلاثون','الرابع والثلاثون','الخامس والثلاثون','السادس والثلاثون','السابع والثلاثون','الثامن والثلاثون','التاسع والثلاثون','الأربعون',
    'الحادي والأربعون','الثاني والأربعون','الثالث والأربعون','الرابع والأربعون','الخامس والأربعون','السادس والأربعون','السابع والأربعون','الثامن والأربعون','التاسع والأربعون','الخمسون',
    'الحادي والخمسون','الثاني والخمسون','الثالث والخمسون','الرابع والخمسون','الخامس والخمسون','السادس والخمسون','السابع والخمسون','الثامن والخمسون','التاسع والخمسون','الستون'];

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function qFontIdx() { var i = store('noor-qfont'); return (typeof i === 'number' && QFONTS[i]) ? i : 0; }
  function qSize() { var s = store('noor-qsize'); return (typeof s === 'number' && s >= 16 && s <= 48) ? s : 26; }
  function reciterIdx() {
    var i = store('noor-reciter');
    return (typeof i === 'number' && DATA.reciters[i]) ? i : Math.max(0, DATA.reciters.findIndex(function (r) { return r.n.indexOf('السديس') !== -1; }));
  }
  function reciter() { return DATA.reciters[reciterIdx()]; }
  function surahAudioUrl(n, r) { return r.s + ('00' + n).slice(-3) + '.mp3'; }

  function quranList() {
    var html = viewBar('المصحف', '١١٤ سورة · رسم عثماني');
    html += '<button class="qn-rec-pick" type="button" id="qRecList">القارئ الحالي: <b>' + esc(reciter().n) + '</b> <span>(تغيير — ' + DATA.reciters.length + ' قارئ)</span></button>';
    html += '<div class="bx-field"><input class="bx-input" id="qSearch" placeholder="دوّر على سورة بالاسم…" autocomplete="off"></div>';
    html += '<div class="bx-list" id="qList">' + DATA.surahs.map(function (s) {
      return '<a class="bx-row" data-name="' + esc(s.name) + '" href="#/quran/' + s.n + '">' +
        '<span class="bx-row-num">' + s.n + '</span>' +
        '<span class="bx-row-main"><b>' + esc(s.name) + '</b><span>' + ayahLabel(s.ayahs) + ' · ' + s.type + '</span></span>' +
        '<span class="bx-row-chev">' + ico('chev') + '</span></a>';
    }).join('') + '</div>';
    app.innerHTML = html;
    var rl = document.getElementById('qRecList');
    if (rl) rl.addEventListener('click', function () { location.hash = '#/reciters'; });
    var q = document.getElementById('qSearch');
    if (q) q.addEventListener('input', function () {
      var v = q.value.trim();
      [].forEach.call(document.querySelectorAll('#qList .bx-row'), function (r) {
        r.style.display = (!v || r.getAttribute('data-name').indexOf(v) !== -1) ? '' : 'none';
      });
    });
  }

  function surahView(n, targetA) {
    var s = DATA.surahs.filter(function (x) { return x.n === n; })[0];
    if (!s) return notFound();
    var r = reciter(), f = QFONTS[qFontIdx()];
    var html = '';
    html += '<div class="qn-top">' +
      '<button class="bx-back" type="button" data-back aria-label="رجوع">' + ico('back') + '</button>' +
      '<h1 class="qn-title">سورة ' + esc(s.name) + '</h1>' +
      '<div class="qn-tools">' +
        '<button class="qn-tool" type="button" id="qFontBtn">نوع الخط<span>' + esc(f.name) + '</span></button>' +
        '<button class="qn-tool" type="button" id="qMinus">تصغير</button>' +
        '<button class="qn-tool" type="button" id="qPlus">تكبير</button>' +
        '<button class="qn-tool" type="button" id="qTaj">ألوان التجويد<span id="qTajState">' + (tajOn() ? 'شغالة' : 'مقفلة') + '</span></button>' +
      '</div></div>';

    html += '<button class="qn-listen" type="button" id="qListen">' + ico('play') + '<span>استمع للسورة</span></button>';

    html += '<div class="qn-dl">' +
      '<div class="qn-dl-text">الاستماع بدون نت بصوت <b id="qRecName">' + esc(r.n) + '</b>: حجمها <b id="qSize">…</b> ميجابايت — نزّلها على جهازك، والملف المنزّل بيشتغل من غير نت في مشغّل الملفات</div>' +
      '<a class="qn-dl-btn" id="qDl" href="' + surahAudioUrl(n, r) + '" download="' + esc(s.name) + ' - ' + esc(r.n) + '.mp3" target="_blank" rel="noopener">تنزيل</a>' +
      '</div>';
    html += '<button class="qn-rec-pick" type="button" id="qRecPick">تغيير القارئ — ' + esc(r.n) + ' <span>(' + DATA.reciters.length + ' قارئ)</span></button>';

    html += '<div id="qTafsir" hidden></div>';
    html += '<p class="qn-hint" id="qHint">' + (tajOn()
      ? 'ألوان التجويد شغالة — ﴿رقم الآية﴾ يفتح التفسير والحفظ. اقفل الألوان عشان تسمع أي كلمة لوحدها.'
      : 'اضغط على أي كلمة تسمعها لوحدها، واضغط ﴿رقم الآية﴾ يفتح التفسير والحفظ.') + '</p>';
    html += '<div class="qn-mushaf" id="qMushaf" style="--qfont:' + f.css + ';--qfs:' + qSize() + 'px">' + loading('بيجيب السورة…') + '</div>';

    app.innerHTML = html;
    bindSurahControls(n, s);

    var ready = tajOn()
      ? Promise.all([loadSurahText(n), loadTajText(n).catch(function () { return null; })])
      : loadSurahText(n).then(function (d) { return [d, null]; });
    ready.then(function (res) {
      var data = res[0], taj = res[1];
      renderMushaf(data, n, targetA, taj);
      if (tajOn() && !taj) {
        var hint = document.getElementById('qHint');
        if (hint) hint.innerHTML = 'ألوان التجويد محتاجة تتحمّل مرة واحدة وأنت متصل — النص ظاهر دلوقتي بدون ألوان.';
      }
      loadAudioSize(n);
    }).catch(function (e) {
      var box = document.getElementById('qMushaf');
      if (box) box.innerHTML = fail('نص السورة من Al Quran Cloud، والطلب فشل (' + esc(e.message) + ').');
    });
  }

  var BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

  /* نص المصحف كامل محفوظ مع التطبيق (quran-offline.js) — بيشتغل من غير نت من أول مرة */
  var qLocalPromise = null;
  function quranLocalReady() {
    if (window.QURAN_TEXT) return Promise.resolve(window.QURAN_TEXT);
    if (qLocalPromise) return qLocalPromise;
    qLocalPromise = new Promise(function (resolve) {
      var t0 = Date.now();
      (function poll() {
        if (window.QURAN_TEXT) return resolve(window.QURAN_TEXT);
        if (Date.now() - t0 > 9000) return resolve(null);
        setTimeout(poll, 60);
      })();
    });
    return qLocalPromise;
  }
  function localSurahRaw(n) {
    var all = window.QURAN_TEXT;
    if (!all || !all[String(n)]) return null;
    return all[String(n)].map(function (a, i) {
      return { numberInSurah: i + 1, text: a[0], juz: a[1], hizbQuarter: a[2] };
    });
  }
  function shapeAyahs(raw, n) {
    if (n === 1 && raw[0]) BASMALA = String(raw[0].text).replace(/^\ufeff/, '').trim() || BASMALA;
    return raw.map(function (a, i) {
      var txt = String(a.text).replace(/^\ufeff/, '');
      // المصدر بيحط البسملة في أول آية من كل سورة (ما عدا التوبة) — نفصلها زي المصحف
      if (i === 0 && n !== 1 && n !== 9 && BASMALA) {
        var bt = txt.split(/\s+/).filter(Boolean);
        if (bt.length > 4 && normAr(bt.slice(0, 4).join(' ')) === normAr(BASMALA)) txt = bt.slice(4).join(' ');
      }
      return { n: i + 1, text: txt, juz: a.juz, hizb: Math.ceil(a.hizbQuarter / 4) };
    });
  }
  function loadSurahText(n) {
    if (surahCache[n]) return Promise.resolve(surahCache[n]);
    var local = localSurahRaw(n);
    if (local) {
      var out = shapeAyahs(local, n);
      surahCache[n] = out;
      return Promise.resolve(out);
    }
    return quranLocalReady().then(function () {
      var again = localSurahRaw(n);
      if (again) {
        var o2 = shapeAyahs(again, n);
        surahCache[n] = o2;
        return o2;
      }
      return api('https://api.alquran.cloud/v1/surah/' + n + '/quran-uthmani', 15000).then(function (j) {
        var o3 = shapeAyahs(j.data.ayahs, n);
        surahCache[n] = o3;
        return o3;
      });
    });
  }

  function renderMushaf(ayahs, n, targetA, taj) {
    var box = document.getElementById('qMushaf');
    if (!box) return;
    var html = '', lastJuz = 0, lastHizb = 0;
    if (n !== 1 && n !== 9) html += '<div class="qn-basmala">' + esc(BASMALA) + '</div>';
    ayahs.forEach(function (a) {
      if (a.juz !== lastJuz) {
        html += '<div class="qn-label">الجزء ' + (ORD[a.juz - 1] || a.juz) + '</div>';
        lastJuz = a.juz;
      }
      if (a.hizb !== lastHizb) {
        html += '<div class="qn-label qn-label-hizb">الحزب ' + (ORD[a.hizb - 1] || a.hizb) + '</div>';
        lastHizb = a.hizb;
      }
      var body = (taj && taj[a.n]) ? tajHtml(taj[a.n]) : ayahWords(n, a.n, a.text);
      html += '<span class="qn-v' + (isSaved(n, a.n) ? ' is-saved' : '') + '" data-a="' + a.n + '">' +
        body +
        '<button class="qn-vnum" type="button" data-ayah="' + a.n + '" aria-label="تفسير الآية ' + a.n + '">﴿' + arNum(a.n) + '﴾</button> </span>';
    });
    box.innerHTML = '<div class="qn-flow">' + html + '</div>';
    box.addEventListener('click', function (ev) {
      var num = ev.target.closest('[data-ayah]');
      if (num) { ev.stopPropagation(); openTafsir(parseInt(num.getAttribute('data-ayah'), 10)); return; }
      var w = ev.target.closest('.qn-w');
      if (w) { ev.preventDefault(); playWord(w); }
    });
    if (targetA) {
      var hit = box.querySelector('.qn-v[data-a="' + targetA + '"]');
      if (hit) {
        hit.classList.add('is-jump');
        setTimeout(function () { hit.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
        setTimeout(function () { hit.classList.remove('is-jump'); }, 4200);
      }
    }
  }

  function openTafsir(num) {
    var panel = document.getElementById('qTafsir');
    if (!panel) return;
    var n = parseInt((location.hash.split('/')[2] || '1'), 10);
    var ed = TAFSIRS[tafsirIdx()];
    var on = isSaved(n, num);
    panel.hidden = false;
    panel.innerHTML = '<div class="qn-taf">' +
      '<div class="qn-taf-top"><b>تفسير الآية ' + arNum(num) + '</b>' +
      '<div class="qn-taf-acts">' +
        '<button class="qn-mini' + (on ? ' is-on' : '') + '" type="button" id="qSaveAyah">' + ico('bookmark') + '<span>' + (on ? 'محفوظة' : 'حفظ') + '</span></button>' +
        '<button class="qn-mini" type="button" id="qTafsirClose">إغلاق</button>' +
      '</div></div>' +
      '<button class="qn-edpick" type="button" id="qEdPick" aria-haspopup="dialog">' +
        '<span id="qEdName">' + esc(ed.name) + '</span>' + ico('chev') + '</button>' +
      '<div class="qn-tafsir-body" id="qTafsirBody" style="--qfs:' + qSize() + 'px">' + loading('بيجيب التفسير…') + '</div>' +
      '<p class="qn-taf-src" id="qTafsirSrc"></p></div>';
    document.getElementById('qTafsirClose').addEventListener('click', function () { panel.hidden = true; });
    document.getElementById('qEdPick').addEventListener('click', function () { openEdSheet(n, num); });
    document.getElementById('qSaveAyah').addEventListener('click', function () {
      var arr = surahCache[n] || [];
      var ay = arr.filter(function (x) { return x.n === num; })[0];
      var now = toggleSave(n, num, ay ? ay.text : '');
      var b = document.getElementById('qSaveAyah');
      if (b) {
        b.className = 'qn-mini' + (now ? ' is-on' : '');
        b.innerHTML = ico('bookmark') + '<span>' + (now ? 'محفوظة' : 'حفظ') + '</span>';
      }
    });
    loadTafsir(n, num, ed, document.getElementById('qTafsirBody'));
    panel.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function openEdSheet(s, a) {
    closeEdSheet();
    var cur = tafsirIdx();
    var wrap = document.createElement('div');
    wrap.className = 'qn-sheet-wrap';
    wrap.id = 'qEdSheet';
    wrap.innerHTML = '<div class="qn-sheet-back"></div><div class="qn-sheet" role="dialog" aria-modal="true" aria-label="نوع التفسير">' +
      '<div class="qn-sheet-grip"></div>' +
      TAFSIRS.map(function (t, i) {
        return '<button class="qn-sheet-row" type="button" data-ed="' + i + '"' + (i === cur ? ' aria-current="true"' : '') + '>' +
          '<span>' + esc(t.name) + '</span>' + (i === cur ? ico('check') : '') + '</button>';
      }).join('') +
      '<button class="qn-sheet-row qn-sheet-hide" type="button" data-hide="1"><span>إخفاء</span></button></div>';
    document.body.appendChild(wrap);
    wrap.querySelector('.qn-sheet-back').addEventListener('click', closeEdSheet);
    [].forEach.call(wrap.querySelectorAll('[data-ed]'), function (b) {
      b.addEventListener('click', function () {
        var k = parseInt(b.getAttribute('data-ed'), 10);
        store('noor-tafsir', TAFSIRS[k].key);
        closeEdSheet();
        var nm = document.getElementById('qEdName');
        if (nm) nm.textContent = TAFSIRS[k].name;
        loadTafsir(s, a, TAFSIRS[k], document.getElementById('qTafsirBody'));
      });
    });
    wrap.querySelector('[data-hide]').addEventListener('click', function () {
      closeEdSheet();
      var pn = document.getElementById('qTafsir');
      if (pn) pn.hidden = true;
    });
  }
  function closeEdSheet() {
    var w = document.getElementById('qEdSheet');
    if (w && w.parentNode) w.parentNode.removeChild(w);
  }

  function loadTafsir(s, a, ed, target) {
    if (!target) return;
    var body = document.getElementById('qTafsirBody');
    if (body) body.style.setProperty('--qfs', qSize() + 'px');
    var cached = tafMem[s + '|' + ed.key + '|' + a];
    if (cached !== undefined) { paintTafsir(target, cached); setTafSrc(s, a, ed); return; }
    target.innerHTML = loading('بيجيب التفسير…');
    setTafSrc(s, a, ed);
    fetchTafsir(s, a, ed).then(function (txt) { paintTafsir(target, txt); setTafSrc(s, a, ed); })
      .catch(function () { target.innerHTML = '<p>' + (isDown() ? 'محتاج نت عشان تجيب التفسير للآية دي أول مرة.' : 'مش قادر أجيب التفسير دلوقتي — جرّب تاني.') + '</p>'; });
  }
  function paintTafsir(target, txt) {
    target.innerHTML = txt
      ? txt.split('\n').filter(function (x) { return x.trim(); }).map(function (par) { return '<p>' + esc(par) + '</p>'; }).join('')
      : '<p>' + (isDown() ? 'محتاج نت عشان تجيب التفسير للآية دي أول مرة.' : 'مفيش نص للآية دي في النسخة المتاحة من التفسير ده — جرّب تفسير تاني من القائمة.') + '</p>';
  }
  /* سطر المصدر اللي بيتكتب تحت نص التفسير */
  function setTafSrc(s, a, ed) {
    var src = document.getElementById('qTafsirSrc');
    if (!src) return;
    var used = tafMem[s + '|' + ed.key + '|' + a + '|src'] || ed.srcName;
    src.textContent = 'المصدر: ' + used + ' · ' + (isDown()
      ? 'التفسير محتاج نت أول مرة، وبعد كده بيفتح من جهازك.'
      : 'التفسير بيتحمّل من النت مرة واحدة لكل آية ويفضل محفوظ على جهازك.');
  }

  function loadAudioSize(n) {
    var el = document.getElementById('qSize');
    if (!el) return;
    var url = surahAudioUrl(n, reciter());
    el.textContent = '…';
    fetch(url, { method: 'HEAD' }).then(function (res) {
      var len = res.headers.get('content-length');
      el.textContent = len ? (parseInt(len, 10) / 1048576).toFixed(1) : '—';
    }).catch(function () { el.textContent = '—'; });
  }

  var qAudio = null;
  function bindSurahControls(n, s) {
    var mf = document.getElementById('qMushaf');
    var plus = document.getElementById('qPlus'), minus = document.getElementById('qMinus');
    function applySize(sz) {
      sz = Math.max(18, Math.min(44, sz));
      store('noor-qsize', sz);
      if (mf) mf.style.setProperty('--qfs', sz + 'px');
      var tbz = document.getElementById('qTafsirBody');
      if (tbz) tbz.style.setProperty('--qfs', sz + 'px');
    }
    if (plus) plus.addEventListener('click', function () { applySize(qSize() + 2); });
    if (minus) minus.addEventListener('click', function () { applySize(qSize() - 2); });

    var fb = document.getElementById('qFontBtn');
    if (fb) fb.addEventListener('click', function () {
      var i = (qFontIdx() + 1) % QFONTS.length;
      store('noor-qfont', i);
      if (mf) mf.style.setProperty('--qfont', QFONTS[i].css);
      fb.innerHTML = 'نوع الخط<span>' + QFONTS[i].name + '</span>';
    });

    var listen = document.getElementById('qListen');
    if (listen) listen.addEventListener('click', function () {
      var url = surahAudioUrl(n, reciter());
      var a = ensureAudio();
      if (qPlaying && qPlaying.n === n && a.src === url && !a.paused) { a.pause(); syncPlayer(); return; }
      if (a.src !== url) { a.src = url; try { a.load(); } catch (e) {} }
      qPlaying = { n: n, name: s.name };
      showPlayer();
      listen.innerHTML = ico('play') + '<span>بيحمّل…</span>';
      a.play().then(function () { syncPlayer(); }).catch(function (err) {
        var blocked = err && err.name === 'NotAllowedError';
        listen.innerHTML = ico('play') + '<span>' + (blocked ? 'دوس تشغيل تاني' : 'الملف مش راضي يفتح — جرّب تاني') + '</span>';
      });
      syncPlayer();
    });

    var pick = document.getElementById('qRecPick');
    if (pick) pick.addEventListener('click', function () { reciterSheet(n); });

    var tj = document.getElementById('qTaj');
    if (tj) tj.addEventListener('click', function () {
      store('noor-tajweed', tajOn() ? 0 : 1);
      surahView(n, 0);
    });
  }

  function reciterSheet(n) { reciterListView('#/quran/' + n); }

  function reciterListView(backHash) {
    var html = viewBar('القراء', DATA.reciters.length + ' قارئ · حفص عن عاصم');
    html += '<div class="bx-field"><input class="bx-input" id="rSearch" placeholder="اكتب اسم القارئ…" autocomplete="off"></div>';
    html += '<div class="bx-list" id="rList"></div>';
    app.innerHTML = html;
    var cur = reciterIdx();
    function render(q) {
      q = (q || '').trim();
      var list = DATA.reciters.map(function (r, i) { return { r: r, i: i }; })
        .filter(function (x) { return !q || x.r.n.indexOf(q) !== -1; });
      var box = document.getElementById('rList');
      box.innerHTML = list.length ? list.map(function (x) {
        return '<button class="bx-row" type="button" data-ri="' + x.i + '">' +
          '<span class="bx-row-num">' + (x.i + 1) + '</span>' +
          '<span class="bx-row-main"><b>' + esc(x.r.n) + '</b><span>' + esc(x.r.r) + '</span></span>' +
          (x.i === cur ? '<span class="bx-row-chev">' + ico('play') + '</span>' : '') + '</button>';
      }).join('') : '<div class="bx-empty"><b>مفيش قارئ بالاسم ده</b>جرّب جزء من الاسم.</div>';
      [].forEach.call(box.querySelectorAll('[data-ri]'), function (b) {
        b.addEventListener('click', function () {
          store('noor-reciter', +b.getAttribute('data-ri'));
          if (qBar && !qBar.hidden && qPlaying) {
            var a = ensureAudio();
            a.src = surahAudioUrl(qPlaying.n, reciter());
            a.play().catch(function () {});
          }
          var target = backHash || '#/quran';
          lastRecBack = null;
          if (location.hash === target) route(); else location.hash = target;
        });
      });
    }
    render('');
    var q = document.getElementById('rSearch');
    if (q) q.addEventListener('input', function () { render(q.value); });
  }

  /* ---------- radio ---------- */
  function radioView(activeId) {
    var st = RADIO.filter(function (r) { return r.id === (activeId || (store('noor-radio') || 'cairo')); })[0] || RADIO[0];
    var playing = qPlaying && qPlaying.type === 'live' && qPlaying.id === st.id && qAudio && !qAudio.paused;
    var html = '<a class="rd-crumb" href="#/">الرئيسية ' + ico('chev') + '</a>';
    html += '<div class="rd-head"><h1>إذاعة القرآن الكريم</h1><p>' + esc(st.city) + '</p></div>';
    html += offlineNote('البث المباشر محتاج نت — بيتشغّل من غير نت لما النت يرجع.');
    html += '<div class="rd-card">' +
      '<span class="rd-live"><i></i> بث مباشر</span>' +
      '<h3>' + esc(st.name) + '</h3>' +
      '<p class="rd-sub">' + esc(st.sub) + '</p>' +
      '<button class="rd-play' + (playing ? ' is-playing' : '') + '" type="button" id="rdPlay" aria-label="' + (playing ? 'إيقاف البث' : 'تشغيل البث') + '">' +
        (playing ? ico('pause') : ico('play')) + '</button>' +
      '<p class="rd-hint">' + (playing ? 'البث شغال — اضغط عشان توقف' : 'اضغط تشغيل عشان تسمع البث') + '</p>' +
      '</div>';
    html += '<p class="rd-note">البث مباشر ومحتاج نت، ومش بيتحمّل على الموبايل عشان كده مش بيشتغل من غير نت. لو قفلت الشاشة وهو شغال هيكمل زي القرآن.</p>';
    html += '<div class="rd-others"><span>إذاعات تانية</span><div class="rd-chips">' + RADIO.map(function (r) {
      return '<button type="button" class="qn-chip" data-st="' + r.id + '" aria-pressed="' + (r.id === st.id) + '">' + esc(r.name) + '</button>';
    }).join('') + '</div></div>';
    html += '<p class="bx-note">مصدر البث: ' + (st.id === 'cairo' ? 'RadioJar — إذاعة القرآن الكريم من القاهرة' : 'Qurango (qurango.net)') + '. لو البث مش شغال عندك، جرّب إذاعة تانية أو ارجع بعد شوية.</p>';
    app.innerHTML = html;

    var pb = document.getElementById('rdPlay');
    if (pb) pb.addEventListener('click', function () {
      if (playing) { pauseLive(); radioView(st.id); return; }
      playLive(st);
      setTimeout(function () { if (document.getElementById('rdPlay')) radioView(st.id); }, 300);
    });
    [].forEach.call(document.querySelectorAll('[data-st]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-st');
        store('noor-radio', id);
        var target = RADIO.filter(function (r) { return r.id === id; })[0];
        if (target) playLive(target);
        radioView(id);
      });
    });
  }

  function playLive(st) {
    var a = ensureAudio();
    var i = 0;
    qPlaying = { type: 'live', id: st.id, name: st.name, urls: st.urls, idx: 0 };
    a.onerror = function () {
      if (!qPlaying || qPlaying.type !== 'live') return;
      if (qPlaying.idx + 1 < qPlaying.urls.length) {
        qPlaying.idx++;
        a.src = qPlaying.urls[qPlaying.idx];
        a.play().catch(function () {});
      }
    };
    a.src = st.urls[0];
    showPlayer();
    a.play().catch(function () {});
    syncPlayer();
  }
  function pauseLive() {
    var a = ensureAudio();
    a.pause();
    if (qBar) hidePlayer();
    syncPlayer();
  }

  /* ---------- adhkar ---------- */
  function adhkarList() {
    var html = viewBar('الأذكار', 'أذكار وأدعية بحسب المناسبة');
    html += '<p class="bx-explainer">من «حصن المسلم». اختار الباب تشوف الأذكار بنصها وعدد التكرار.</p>';
    html += '<div id="zkBody">' + loading('بيجيب الأبواب…') + '</div>';
    app.innerHTML = html;
    loadAdhkarIndex().then(function (list) {
      var body = document.getElementById('zkBody');
      if (!body) return;
      body.innerHTML = '<div class="bx-list">' + list.map(function (c, i) {
        return '<a class="bx-row" href="#/adhkar/' + c.ID + '">' +
          '<span class="bx-row-num">' + (i + 1) + '</span>' +
          '<span class="bx-row-main"><b>' + esc(c.TITLE) + '</b><span>اقرأ الباب</span></span>' +
          '<span class="bx-row-chev">' + ico('chev') + '</span></a>';
      }).join('') + '</div>';
    }).catch(function (e) {
      var body = document.getElementById('zkBody');
      if (body) body.innerHTML = fail('الأذكار جاية من hisnmuslim.com، والطلب فشل (' + esc(e.message) + ').');
    });
  }
  function loadAdhkarIndex() {
    var cached = store('noor-adhkar-index');
    if (cached && cached.length) return Promise.resolve(cached);
    return api('https://www.hisnmuslim.com/api/ar/husn_ar.json', 15000).then(function (j) {
      var list = j['العربية'] || [];
      store('noor-adhkar-index', list);
      return list;
    });
  }
  function adhkarCategory(id) {
    var html = viewBar('باب الأذكار', 'من حصن المسلم');
    html += '<div id="zkCat">' + loading('بيجيب الأذكار…') + '</div>';
    app.innerHTML = html;
    api('https://www.hisnmuslim.com/api/ar/' + id + '.json', 15000).then(function (j) {
      var key = Object.keys(j)[0], items = j[key] || [];
      var box = document.getElementById('zkCat');
      if (!box) return;
      box.innerHTML = '<div class="bx-secttl"><h2>' + esc(key) + '</h2></div>' + items.map(function (it) {
        var rep = parseInt(it.REPEAT, 10) || 1;
        return '<div class="zk-item"><p class="zk-text">' + esc(it.ARABIC_TEXT) + '</p>' +
          '<div class="zk-meta"><span>التكرار: ' + rep + '</span><span>حصن المسلم</span></div></div>';
      }).join('');
    }).catch(function (e) {
      var box = document.getElementById('zkCat');
      if (box) box.innerHTML = fail('الطلب فشل (' + esc(e.message) + ').');
    });
  }

  /* ---------- duas ---------- */
  function duasView(openIdx) {
    var html = viewBar('الأدعية', 'أدعية من القرآن الكريم');
    html += '<p class="bx-explainer">آيات فيها دعاء، بنص المصحف نفسه. اضغط على المجموعة تشوف الآيات.</p>';
    html += '<div class="bx-list">' + DATA.duas.map(function (g, i) {
      return '<button class="bx-row" type="button" data-dua="' + i + '">' +
        '<span class="bx-row-num">' + (i + 1) + '</span>' +
        '<span class="bx-row-main"><b>' + esc(g.title) + '</b><span>' + ayahLabel(g.keys.length) + '</span></span>' +
        '<span class="bx-row-chev">' + ico('chev') + '</span></button>';
    }).join('') + '</div><div id="duaBody" style="margin-top:12px"></div>';
    app.innerHTML = html;
    function openGroup(i) {
        var b = document.querySelector('[data-dua="' + i + '"]');
        if (!b) return;
        var g = DATA.duas[i];
        var box = document.getElementById('duaBody');
        box.innerHTML = loading('بيجيب الآيات…');
        Promise.all(g.keys.map(function (k) {
          var cached = store('noor-ayah|' + k);
          if (cached) return Promise.resolve(cached);
          return api('https://api.alquran.cloud/v1/ayah/' + k + '/quran-uthmani', 15000).then(function (j) {
            var o = { text: j.data.text.replace(/^\ufeff/, ''), ref: j.data.surah.name + ' · آية ' + j.data.numberInSurah };
            store('noor-ayah|' + k, o);
            return o;
          });
        })).then(function (rows) {
          box.innerHTML = '<div class="bx-secttl"><h2>' + esc(g.title) + '</h2></div>' + rows.map(function (r) {
            return '<div class="du-item"><p class="zk-text">' + esc(r.text) + '</p><div class="du-ref">' + esc(r.ref) + '</div></div>';
          }).join('');
        }).catch(function () { box.innerHTML = fail('مش قادر أجيب الآيات دلوقتي.'); });
    }
    [].forEach.call(document.querySelectorAll('[data-dua]'), function (b) {
      b.addEventListener('click', function () { openGroup(+b.getAttribute('data-dua')); });
    });
    if (typeof openIdx === 'number' && DATA.duas[openIdx]) openGroup(openIdx);
  }

  /* ---------- مشغّل السورة (شريط سفلي) ---------- */
  var qAudio = null, qPlaying = null, qBar = null, lastRecBack = null;

  function ensureAudio() {
    if (!qAudio) {
      qAudio = new Audio();
      qAudio.preload = 'metadata';
      qAudio.addEventListener('timeupdate', syncPlayer);
      qAudio.addEventListener('loadedmetadata', syncPlayer);
      qAudio.addEventListener('play', syncPlayer);
      qAudio.addEventListener('pause', syncPlayer);
      qAudio.addEventListener('ended', syncPlayer);
      qAudio.addEventListener('playing', syncPlayer);
      qAudio.addEventListener('waiting', syncPlayer);
      qAudio.addEventListener('error', function () {
        var b = document.getElementById('qListen');
        if (b && qPlaying && qPlaying.type !== 'live') b.innerHTML = ico('play') + '<span>الملف مش راضي يفتح — جرّب قارئ تاني</span>';
      });
    }
    return qAudio;
  }

  function mmss(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), sec = Math.floor(t % 60);
    return arNum((m < 10 ? '0' : '') + m) + ':' + arNum((sec < 10 ? '0' : '') + sec);
  }

  function buildPlayer() {
    if (qBar) return qBar;
    var el = document.createElement('div');
    el.className = 'qn-bar';
    el.id = 'qnBar';
    el.hidden = true;
    el.innerHTML =
      '<div class="qn-bar-top">' +
        '<div class="qn-bar-ctrl">' +
          '<button class="qn-bar-btn" type="button" data-skip="-10" aria-label="رجوع ١٠ ثوان">' + ico('replay') + '</button>' +
          '<button class="qn-bar-btn qn-bar-play" type="button" id="qnBarPlay" aria-label="تشغيل/إيقاف">' + ico('pause') + '</button>' +
          '<button class="qn-bar-btn" type="button" data-skip="10" aria-label="تقدّم ١٠ ثوان">' + ico('fwd') + '</button>' +
        '</div>' +
        '<span class="qn-bar-live" id="qnBarLive" hidden><i></i> بث مباشر</span>' +
        '<b class="qn-bar-title" id="qnBarTitle">سورة</b>' +
        '<button class="qn-bar-x" type="button" id="qnBarX" aria-label="إغلاق المشغّل">' + ico('close') + '</button>' +
      '</div>' +
      '<button class="qn-bar-rec" type="button" id="qnBarRec">' +
        '<span class="qn-bar-mic">' + ico('mic') + '</span>' +
        '<b>تغيير القارئ</b>' +
        '<span class="qn-bar-recname" id="qnBarRecName"></span>' +
        '<span class="qn-bar-chev">' + ico('chev') + '</span>' +
      '</button>' +
      '<div class="qn-bar-prog">' +
        '<span id="qnBarCur">٠٠:٠٠</span>' +
        '<input type="range" id="qnBarRange" min="0" max="1000" value="0" aria-label="موضع التشغيل">' +
        '<span id="qnBarDur">٠٠:٠٠</span>' +
      '</div>';
    document.body.appendChild(el);
    qBar = el;

    el.querySelector('#qnBarX').addEventListener('click', function () {
      var a = ensureAudio(); a.pause(); hidePlayer();
    });
    el.querySelector('#qnBarPlay').addEventListener('click', function () {
      var a = ensureAudio();
      if (a.paused) a.play().catch(function () {}); else a.pause();
    });
    [].forEach.call(el.querySelectorAll('[data-skip]'), function (b) {
      b.addEventListener('click', function () {
        var a = ensureAudio();
        var d = parseInt(b.getAttribute('data-skip'), 10);
        a.currentTime = Math.max(0, Math.min((a.duration || 0), a.currentTime + d));
        syncPlayer();
      });
    });
    el.querySelector('#qnBarRec').addEventListener('click', function () {
      var back = qPlaying ? '#/quran/' + qPlaying.n : '#/quran';
      location.hash = '#/reciters';
      lastRecBack = back;
    });
    var rg = el.querySelector('#qnBarRange');
    rg.addEventListener('input', function () {
      var a = ensureAudio();
      if (a.duration) a.currentTime = (rg.value / 1000) * a.duration;
      var cur = el.querySelector('#qnBarCur');
      if (cur) cur.textContent = mmss(a.currentTime);
    });
    return el;
  }

  function showPlayer() {
    var el = buildPlayer();
    el.hidden = false;
    document.body.classList.add('has-player');
  }
  function hidePlayer() {
    if (qBar) qBar.hidden = true;
    document.body.classList.remove('has-player');
    syncListenBtn();
  }

  function syncPlayer() {
    if (!qBar || qBar.hidden) { syncListenBtn(); return; }
    var a = qAudio;
    var live = qPlaying && qPlaying.type === 'live';
    var t = qBar.querySelector('#qnBarTitle');
    if (t) t.textContent = qPlaying ? (live ? qPlaying.name : 'سورة ' + qPlaying.name) : 'سورة';
    [].forEach.call(qBar.querySelectorAll('[data-skip]'), function (b) { b.hidden = !!live; });
    var recRow = qBar.querySelector('#qnBarRec');
    if (recRow) recRow.hidden = !!live;
    var prog = qBar.querySelector('.qn-bar-prog');
    if (prog) prog.hidden = !!live;
    var lb = qBar.querySelector('#qnBarLive');
    if (lb) lb.hidden = !live;
    qBar.classList.toggle('is-live', !!live);
    var rn = qBar.querySelector('#qnBarRecName');
    if (rn) rn.textContent = reciter().n;
    var pb = qBar.querySelector('#qnBarPlay');
    if (pb) pb.innerHTML = (a && !a.paused) ? ico('pause') : ico('play');
    var buffering = a && !a.paused && a.readyState < 3;
    var rg = qBar.querySelector('#qnBarRange');
    if (rg && a && a.duration) rg.value = Math.round((a.currentTime / a.duration) * 1000);
    var cur = qBar.querySelector('#qnBarCur'), dur = qBar.querySelector('#qnBarDur');
    if (cur) cur.textContent = buffering ? 'بيحمّل…' : mmss(a ? a.currentTime : 0);
    if (dur) dur.textContent = (a && isFinite(a.duration) && a.duration > 0) ? mmss(a.duration) : '—';
    syncListenBtn();
  }

  function syncListenBtn() {
    var b = document.getElementById('qListen');
    if (!b || !qPlaying) return;
    var sameSurah = (location.hash === '#/quran/' + qPlaying.n);
    var playing = qAudio && !qAudio.paused;
    if (sameSurah && playing) {
      b.innerHTML = ico('pause') + '<span>إيقاف</span>';
      b.classList.add('is-playing');
    } else {
      b.innerHTML = ico('play') + '<span>استمع للسورة</span>';
      b.classList.remove('is-playing');
    }
  }

  /* ---------- tasbih ---------- */
  function tasbihState() {
    var s = store('noor-tasbih');
    if (!s || typeof s.count !== 'number' || typeof s.target !== 'number') s = { count: 0, target: 33, total: 0 };
    if (typeof s.total !== 'number') s.total = 0;
    return s;
  }
  var TB = { beads: [], ring: null, halo: null, cur: -1, R: 14 };

  function tasbihView() {
    var st = tasbihState();
    var html = '<div class="tb-top">' +
      '<button class="tb-btn" type="button" data-back>رجوع</button>' +
      '<b>السبحة</b>' +
      '<button class="tb-btn" type="button" id="tbReset">تصفير</button></div>';
    html += '<div class="tb-stage" id="tbStage" role="button" tabindex="0" aria-label="عدّ التسبيح"><svg id="tbSvg" viewBox="0 0 360 430" preserveAspectRatio="xMidYMid meet"></svg></div>';
    html += '<div class="tb-goals">' + [33, 99, 0].map(function (g) {
      return '<button type="button" data-goal="' + g + '" class="' + (st.target === g ? 'on' : '') + '">' + (g ? arNum(g) : 'مفتوح') + '</button>';
    }).join('') + '</div>';
    html += '<div class="tb-cnt"><b id="tbN">' + arNum(st.count) + '</b><span id="tbL2">' + (st.target ? 'تسبيحة من ' + arNum(st.target) : 'تسبيحة · مفتوح') + '</span></div>';
    html += '<div class="tb-hint">دوس على السبحة عشان تعدّ</div>';
    html += '<div class="tb-tot" id="tbTot">إجمالي التسبيح: ' + arNum(st.total) + '</div>';
    app.innerHTML = html;

    tbBuild();
    tbPaint();

    var stage = document.getElementById('tbStage');
    if (stage) {
      stage.addEventListener('click', tbTap);
      stage.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tbTap(); } });
    }
    [].forEach.call(document.querySelectorAll('[data-goal]'), function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var cur = tasbihState();
        cur.target = +b.getAttribute('data-goal');
        cur.count = 0;
        store('noor-tasbih', cur);
        vibrate(20);
        tasbihView();
      });
    });
    var rs = document.getElementById('tbReset');
    if (rs) rs.addEventListener('click', function () {
      var cur = tasbihState();
      cur.count = 0;
      store('noor-tasbih', cur);
      vibrate(25);
      tbPaint();
    });
  }

  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  function tbPalette() {
    var t = document.currentScript ? null : null;
    var theme = currentTheme();
    if (theme === 'darkgreen' || theme === 'charcoal') {
      return { bead: ['#8ea6cc', '#4a628a', '#243a5c', '#16253c'], cord: '#3f4c63', goldEdge: '#e9c877' };
    }
    if (theme === 'sand') {
      return { bead: ['#b9a887', '#8a7350', '#5f4c30', '#3f3220'], cord: '#6b5a3a', goldEdge: '#8d6620' };
    }
    return { bead: ['#5c769f', '#2c4166', '#152238', '#0c1526'], cord: '#2b3444', goldEdge: '#8d6620' };
  }

  function tbBuild() {
    var svg = document.getElementById('tbSvg');
    if (!svg) return;
    var st = tasbihState();
    var N = st.target ? st.target : 33;
    var NS = 'http://www.w3.org/2000/svg';
    var P = tbPalette();
    var G = N <= 40
      ? { vb: '0 0 360 430', CX: 180, CY: 210, RX: 106, RY: 160, R: 14.6 }
      : { vb: '0 0 360 660', CX: 180, CY: 300, RX: 152, RY: 262, R: 6.8 };
    svg.setAttribute('viewBox', G.vb);
    var defs = document.createElementNS(NS, 'defs');
    defs.innerHTML = '<radialGradient id="tbg" cx="34%" cy="26%" r="76%">' +
      '<stop offset="0%" stop-color="' + P.bead[0] + '"/><stop offset="38%" stop-color="' + P.bead[1] + '"/>' +
      '<stop offset="75%" stop-color="' + P.bead[2] + '"/><stop offset="100%" stop-color="' + P.bead[3] + '"/></radialGradient>' +
      '<radialGradient id="tbgl" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#e9c877" stop-opacity=".45"/><stop offset="100%" stop-color="#e9c877" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="tbgg" cx="34%" cy="26%" r="76%"><stop offset="0%" stop-color="#fbeec2"/><stop offset="35%" stop-color="#e3c375"/><stop offset="72%" stop-color="#b8892b"/><stop offset="100%" stop-color="#8d6620"/></radialGradient>';
    svg.innerHTML = '';
    svg.appendChild(defs);
    TB.beads = []; TB.cur = -1; TB.R = G.R;

    var halo = document.createElementNS(NS, 'circle');
    halo.setAttribute('r', G.R + 22); halo.setAttribute('fill', 'url(#tbgl)'); halo.setAttribute('opacity', '0');
    svg.appendChild(halo);

    var cord = document.createElementNS(NS, 'ellipse');
    cord.setAttribute('cx', G.CX); cord.setAttribute('cy', G.CY);
    cord.setAttribute('rx', G.RX); cord.setAttribute('ry', G.RY);
    cord.setAttribute('fill', 'none'); cord.setAttribute('stroke', P.cord); cord.setAttribute('stroke-width', '3');
    svg.appendChild(cord);

    for (var i = 0; i < N; i++) {
      var ang = -Math.PI / 2 + (i / N) * Math.PI * 2;
      var x = G.CX + Math.cos(ang) * G.RX, y = G.CY + Math.sin(ang) * G.RY;
      var g = document.createElementNS(NS, 'g');
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', G.R);
      c.setAttribute('fill', 'url(#tbg)'); c.setAttribute('stroke', '#0a1220'); c.setAttribute('stroke-width', '.8');
      g.appendChild(c);
      var h = document.createElementNS(NS, 'ellipse');
      h.setAttribute('cx', x - G.R * 0.32); h.setAttribute('cy', y - G.R * 0.36);
      h.setAttribute('rx', G.R * 0.3); h.setAttribute('ry', G.R * 0.22);
      h.setAttribute('fill', '#ffffff'); h.setAttribute('opacity', '.35');
      h.setAttribute('transform', 'rotate(-25 ' + (x - G.R * 0.32) + ' ' + (y - G.R * 0.36) + ')');
      g.appendChild(h);
      svg.appendChild(g);
      TB.beads.push({ g: g, c: c, h: h, x: x, y: y });
    }

    var bx = G.CX, by = G.CY + G.RY;
    var t = document.createElementNS(NS, 'g');
    t.innerHTML = '<path d="M' + bx + ' ' + (by - 4) + ' L' + bx + ' ' + (by + 22) + '" stroke="' + P.cord + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<ellipse cx="' + bx + '" cy="' + (by + 34) + '" rx="8.5" ry="14" fill="url(#tbg)" stroke="#0a1220" stroke-width=".8"/>' +
      '<path d="M' + (bx - 8) + ' ' + (by + 46) + ' q9 30 2 40 M' + bx + ' ' + (by + 48) + ' q0 32 0 42 M' + (bx + 8) + ' ' + (by + 46) + ' q-9 30 -2 40" stroke="' + P.cord + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    svg.appendChild(t);

    var ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', '#c9a24a'); ring.setAttribute('stroke-width', '2.2'); ring.setAttribute('opacity', '0');
    svg.appendChild(ring);
    TB.ring = ring; TB.halo = halo;
  }

  function tbPaint() {
    var st = tasbihState();
    var n = document.getElementById('tbN');
    if (n) n.textContent = arNum(st.count);
    var l2 = document.getElementById('tbL2');
    if (l2) l2.textContent = st.target ? 'تسبيحة من ' + arNum(st.target) : 'تسبيحة · مفتوح';
    var tot = document.getElementById('tbTot');
    if (tot) tot.textContent = 'إجمالي التسبيح: ' + arNum(st.total);
    var N = st.target ? st.target : 33;
    if (!TB.beads.length) return;
    var i = ((st.count % N) + N) % N;
    if (TB.cur >= 0 && TB.beads[TB.cur]) TB.beads[TB.cur].g.removeAttribute('transform');
    for (var k = 0; k < TB.beads.length; k++) {
      var bd = TB.beads[k], on = k < i;
      bd.c.setAttribute('fill', on ? 'url(#tbgg)' : 'url(#tbg)');
      bd.c.setAttribute('stroke', on ? '#8d6620' : '#0a1220');
      if (bd.h) bd.h.setAttribute('opacity', on ? '.55' : '.35');
    }
    var cur = TB.beads[i];
    if (!cur) return;
    cur.c.setAttribute('fill', 'url(#tbgg)');
    cur.c.setAttribute('stroke', '#8d6620');
    if (cur.h) cur.h.setAttribute('opacity', '.6');
    cur.g.setAttribute('transform', 'translate(' + cur.x + ' ' + cur.y + ') scale(1.14) translate(' + (-cur.x) + ' ' + (-cur.y) + ')');
    TB.ring.setAttribute('cx', cur.x); TB.ring.setAttribute('cy', cur.y);
    TB.ring.setAttribute('r', TB.R + 2.2); TB.ring.setAttribute('opacity', '1');
    TB.halo.setAttribute('cx', cur.x); TB.halo.setAttribute('cy', cur.y);
    TB.halo.setAttribute('r', TB.R + 22); TB.halo.setAttribute('opacity', '1');
    TB.cur = i;
  }

  function tbTap() {
    var st = tasbihState();
    st.count++; st.total++;
    store('noor-tasbih', st);
    vibrate(12);
    if (st.target && st.count % st.target === 0) {
      vibrate([40, 70, 40]);
      flash('تمّت ' + arNum(st.target) + ' تسبيحة. تقبّل الله.');
    }
    tbPaint();
  }

  function flash(msg) {
    var el = document.createElement('div');
    el.className = 'tb-flash';
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    setTimeout(function () { el.classList.remove('in'); el.classList.add('out'); }, 1700);
    setTimeout(function () { el.remove(); }, 2300);
  }

  /* ---------- khatma ---------- */
  /* ---------- الختمة (على منطق كنوز المحراب) ---------- */
  var KH_KEY = 'noor-khatma';
  var KH_PAGES = 604;
  var KH_PRESETS = [3, 7, 10, 15, 20, 30, 60, 90];
  var khPick = 30, khArmed = false, khArmT = null;
  function khISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  /* بداية اليوم بتوقيت القاهرة، عشان وِرد الختمة مايتأثرش بساعة الجهاز */
  function khToday0() { var p = cairoNow(); return new Date(p.y, p.m - 1, p.d); }
  function khState() {
    var st = store(KH_KEY);
    if (st && st.days && st.start && Array.isArray(st.done)) return st;
    return null;
  }
  function khRange(days, t) {
    var from = Math.floor(t * KH_PAGES / days) + 1;
    var to = Math.max(from, Math.floor((t + 1) * KH_PAGES / days));
    return { from: from, to: to };
  }
  function khPageStart(pg) { return DATA.pages[Math.max(0, Math.min(KH_PAGES - 1, pg - 1))]; }
  function khPageName(pg) {
    var q = khPageStart(pg);
    var sr = DATA.surahs[q[0] - 1] || { name: 'سورة' };
    return sr.name + ' ' + arNum(q[1]);
  }
  function khPortion(r) {
    return 'صفحة ' + arNum(r.from) + (r.to > r.from ? '–' + arNum(r.to) : '') + ' · ' + khPageName(r.from);
  }
  function khDayIdx(st) {
    var a = new Date(st.start + 'T00:00:00'); a.setHours(0, 0, 0, 0);
    return Math.min(st.days - 1, Math.max(0, Math.round((khToday0() - a) / 86400000)));
  }
  function khRate(days) { return String(Math.round(KH_PAGES / days * 10) / 10).replace('.', '٫'); }
  function khSub() {
    var st = khState();
    if (!st) return 'ابدأ ختمة';
    return arNum(st.done.length) + ' / ' + arNum(st.days) + ' يوم';
  }
  function khRing(pct) {
    var off = (100.5 * (1 - pct / 100)).toFixed(1);
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<circle cx="20" cy="20" r="16" fill="none" stroke="var(--line)" stroke-width="3.4"/>' +
      '<circle cx="20" cy="20" r="16" fill="none" stroke="var(--green)" stroke-width="3.4" stroke-linecap="round" ' +
      'stroke-dasharray="100.5" stroke-dashoffset="' + off + '" transform="rotate(-90 20 20)"/></svg>';
  }
  function khNextUndone(st) {
    for (var i = 0; i < st.days; i++) if (st.done.indexOf(i) === -1) return i;
    return -1;
  }

  function khatmaView() {
    var st = khState();
    var html = viewBar('ختمة القرآن', '٦٠٤ صفحة مقسّمة على أيامك');

    if (!st) {
      if (KH_PRESETS.indexOf(khPick) === -1) { khPick = 30; }
      html += '<p class="bx-note" style="margin:0 2px 12px">اختر عدد الأيام اللي عايز تختم فيها القرآن، ونقسّم لك صفحات المصحف (٦٠٤ صفحة) على الأيام بالتساوي، ونتابع معك وِردك كل يوم.</p>';
      html += '<div class="kh-lbl">عدد الأيام</div><div class="kh-pills">' +
        KH_PRESETS.map(function (d) {
          return '<button class="kh-pill' + (khPick === d ? ' on' : '') + '" type="button" data-khd="' + d + '" aria-checked="' + (khPick === d) + '">' + arNum(d) + '</button>';
        }).join('') + '</div>';
      html += '<div class="kh-cus"><input class="bx-input" id="khIn" type="number" inputmode="numeric" min="1" max="365" placeholder="عدد آخر"></div>';
      html += '<div class="kh-sel">' + khRate(khPick) + ' صفحة في اليوم</div>';
      html += '<button class="kh-btn kh-btn-g kh-new" type="button" data-kh="start">ابدأ الختمة</button>';
      app.innerHTML = html;
      [].forEach.call(document.querySelectorAll('[data-khd]'), function (b) {
        b.addEventListener('click', function () {
          khPick = parseInt(b.getAttribute('data-khd'), 10);
          khatmaView();
        });
      });
      var inp = document.getElementById('khIn');
      if (inp) inp.addEventListener('input', function () {
        var v = Math.round(Number(inp.value));
        if (v >= 1 && v <= 365) {
          khPick = v;
          var sel = document.querySelector('.kh-sel');
          if (sel) sel.textContent = khRate(v) + ' صفحة في اليوم';
          [].forEach.call(document.querySelectorAll('[data-khd]'), function (x) { x.className = 'kh-pill'; x.setAttribute('aria-checked', 'false'); });
        }
      });
      var sb = document.querySelector('[data-kh="start"]');
      if (sb) sb.addEventListener('click', function () {
        store(KH_KEY, { days: khPick, start: khISO(khToday0()), done: [] });
        khatmaView();
      });
      return;
    }

    var today = khDayIdx(st);
    var next = khNextUndone(st);
    var finished = next === -1;
    var day = finished ? today : next;
    var part = khRange(st.days, day);
    var pct = Math.round(st.done.length / st.days * 100);
    var pctTxt = arNum(pct) + '٪';

    html += '<div class="kh-card"><div class="kh-ring">' + khRing(pct) + '<b>' + pctTxt + '</b></div>' +
      '<div class="kh-tx"><b>' + (finished ? 'أتممت الختمة' : 'وِرد اليوم') + '</b>' +
      '<small>' + arNum(st.days) + ' يوم · ' + khRate(st.days) + ' صفحة في اليوم</small></div></div>';

    if (finished) {
      html += '<div class="kh-done">ما شاء الله، أتممت الختمة. 🎉<br>تقدر تبدأ ختمة جديدة من تحت.</div>';
    } else {
      html += '<div class="kh-today"><div class="t1">وِرد اليوم</div>' +
        '<div class="t2">اليوم ' + arNum(day + 1) + ' / ' + arNum(st.days) + ' — ' + khPortion(part) + '</div>' +
        '<div class="kh-btns">' +
          '<button class="kh-btn kh-btn-g" type="button" data-kh="read">اقرأ الآن</button>' +
          '<button class="kh-btn" type="button" data-kh="done">قرأته ✓</button>' +
        '</div></div>';
    }

    html += '<div class="kh-bar"><i style="width:' + pct + '%"></i></div>';
    html += '<div class="kh-meta"><span>خلصت <b>' + arNum(st.done.length) + '</b> من ' + arNum(st.days) + ' يوم</span><span>' + pctTxt + '</span></div>';

    html += '<div class="kh-lbl">كل الأيام</div><div class="kh-days">';
    for (var i = 0; i < st.days; i++) {
      var r = khRange(st.days, i);
      var on = st.done.indexOf(i) !== -1;
      html += '<label class="kh-day' + (on ? ' on' : '') + (i === today ? ' is-today' : '') + '">' +
        '<input type="checkbox" data-day="' + i + '"' + (on ? ' checked' : '') + '>' +
        '<span class="n">اليوم ' + arNum(i + 1) + '</span>' +
        '<span class="p">' + khPortion(r) + '</span></label>';
    }
    html += '</div>';
    html += '<p class="bx-note">يُحفظ تقدّمك على الجهاز ده، ويرجع زي ما هو لما تفتح التطبيق تاني.</p>';
    html += '<button class="kh-btn kh-btn-g kh-new" type="button" data-kh="reset">' + (khArmed ? 'ختمة جديدة؟ سيُمسح تقدّمك الحالي.' : 'ختمة جديدة') + '</button>';

    app.innerHTML = html;

    [].forEach.call(document.querySelectorAll('[data-day]'), function (cb) {
      cb.addEventListener('change', function () {
        var cur = khState();
        if (!cur) return;
        var d = parseInt(cb.getAttribute('data-day'), 10);
        if (cb.checked) { if (cur.done.indexOf(d) === -1) cur.done.push(d); }
        else cur.done = cur.done.filter(function (x) { return x !== d; });
        store(KH_KEY, cur);
        khatmaView();
      });
    });
    [].forEach.call(document.querySelectorAll('[data-kh]'), function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-kh');
        var cur = khState();
        if (!cur) return;
        if (act === 'done') {
          var k = khNextUndone(cur);
          if (k !== -1) { cur.done.push(k); store(KH_KEY, cur); khatmaView(); }
        } else if (act === 'read') {
          var rr = khRange(cur.days, khNextUndone(cur) === -1 ? khDayIdx(cur) : khNextUndone(cur));
          var pg = khPageStart(rr.from);
          location.hash = '#/quran/' + pg[0] + '/' + pg[1];
        } else if (act === 'reset') {
          if (khArmed) {
            khArmed = false;
            if (khArmT) clearTimeout(khArmT);
            store(KH_KEY, null);
            khatmaView();
          } else {
            khArmed = true;
            khatmaView();
            if (khArmT) clearTimeout(khArmT);
            khArmT = setTimeout(function () { khArmed = false; khatmaView(); }, 5000);
          }
        }
      });
    });
  }

  /* ---------- المحفوظات ---------- */
  function savedView() {
    var list = savedList();
    var html = viewBar('المحفوظات', list.length ? list.length + ' آية محفوظة' : 'مفيش آيات محفوظة');
    if (!list.length) {
      html += '<div class="bx-empty"><b>مفيش آيات محفوظة لسه</b>افتح أي سورة، اضغط على رقم الآية ﴿١﴾ عشان يفتح التفسير، وبعدها اضغط «حفظ». الآية هتتعلّم في المصحف وتظهر هنا على طول.</div>';
      app.innerHTML = html;
      return;
    }
    html += '<div class="sv-list">' + list.map(function (x, i) {
      var sr = DATA.surahs[x.s - 1] || { name: 'سورة ' + x.s };
      return '<div class="sv-row">' +
        '<a class="sv-main" href="#/quran/' + x.s + '/' + x.a + '">' +
          '<b>سورة ' + esc(sr.name) + ' · آية ' + arNum(x.a) + '</b>' +
          '<span>' + esc(x.t) + '</span></a>' +
        '<button class="sv-del" type="button" data-del="' + i + '" aria-label="إزالة من المحفوظات">' + ico('close') + '</button></div>';
    }).join('') + '</div>';
    app.innerHTML = html;
    [].forEach.call(document.querySelectorAll('[data-del]'), function (b) {
      b.addEventListener('click', function () {
        var idx = parseInt(b.getAttribute('data-del'), 10);
        store('noor-saved', savedList().filter(function (x, kk) { return kk !== idx; }));
        savedView();
      });
    });
  }


  /* ---------- الأحاديث (hadeethenc.com) ---------- */
  var HD_API = 'https://hadeethenc.com/api/v1';
  var HD_CATS = null, HD_LIST = {}, HD_ONE = {};
  function hdGet(path) { return api(HD_API + path, 20000); }
  function hdSaved() { var v = store('noor-hadith'); return Array.isArray(v) ? v : []; }
  function hdIsSaved(id) { return hdSaved().some(function (x) { return String(x.id) === String(id); }); }
  function hdToggleSave(item) {
    var list = hdSaved().filter(function (x) { return String(x.id) !== String(item.id); });
    if (!hdIsSaved(item.id)) {
      list.unshift({ id: item.id, title: item.title, grade: item.grade || '', attribution: item.attribution || '', at: Date.now() });
    }
    store('noor-hadith', list);
    return hdIsSaved(item.id);
  }

  function hadithHome() {
    var html = viewBar('الأحاديث', 'من موسوعة الحديث — hadeethenc.com');
    html += '<div class="bx-field"><input class="bx-input" id="hdSearch" placeholder="دوّر على باب…" autocomplete="off"></div>';
    html += '<div class="bx-list" id="hdCats">' + loading('بيجيب الأبواب…') + '</div>';
    app.innerHTML = html;
    function paint(q) {
      var box = document.getElementById('hdCats');
      if (!box) return;
      q = (q || '').trim();
      var list = (HD_CATS || []).filter(function (c) { return !q || c.title.indexOf(q) !== -1; });
      box.innerHTML = list.length ? list.map(function (c) {
        return '<a class="bx-row" href="#/hadith/c/' + esc(c.id) + '">' +
          '<span class="bx-row-main"><b>' + esc(c.title) + '</b><span>' + arNum(parseInt(c.hadeeths_count, 10) || 0) + ' حديث</span></span>' +
          '<span class="bx-row-chev">' + ico('chev') + '</span></a>';
      }).join('') : '<div class="bx-empty"><b>مفيش باب بالاسم ده</b>جرّب كلمة تانية.</div>';
    }
    if (HD_CATS) { paint(''); } else {
      hdGet('/categories/roots/?language=ar').then(function (j) {
        HD_CATS = Array.isArray(j) ? j : [];
        paint('');
      }).catch(function () {
        var box = document.getElementById('hdCats');
        if (box) box.innerHTML = fail('موسوعة الحديث (hadeethenc.com) مش بترد دلوقتي.');
      });
    }
    var inp = document.getElementById('hdSearch');
    if (inp) inp.addEventListener('input', function () { paint(inp.value); });
  }

  function hadithList(catId) {
    var cat = (HD_CATS || []).filter(function (c) { return String(c.id) === String(catId); })[0];
    var html = '<a class="rd-crumb" href="#/hadith">الأحاديث ' + ico('chev') + '</a>';
    html += '<div class="rd-head"><h1>' + esc(cat ? cat.title : 'باب') + '</h1><p>' +
      (cat ? arNum(parseInt(cat.hadeeths_count, 10) || 0) + ' حديث' : '') + '</p></div>';
    html += '<div class="bx-field"><input class="bx-input" id="hdQ" placeholder="دوّر في عناوين الأحاديث…" autocomplete="off"></div>';
    html += '<div class="hd-list" id="hdList">' + loading('بيجيب الأحاديث…') + '</div>';
    html += '<div id="hdMore"></div>';
    app.innerHTML = html;

    var page = 0, all = [], filter = '';
    function paint() {
      var box = document.getElementById('hdList');
      if (!box) return;
      var list = all.filter(function (x) { return !filter || x.title.indexOf(filter) !== -1; });
      box.innerHTML = list.length ? list.map(function (x) {
        return '<a class="hd-row" href="#/hadith/h/' + esc(x.id) + '">' +
          '<span class="hd-row-t">' + esc(x.title) + '</span>' +
          (hdIsSaved(x.id) ? '<span class="hd-row-mark">' + ico('bookmark') + '</span>' : '') + '</a>';
      }).join('') : '<div class="bx-empty"><b>مفيش حديث بالكلمة دي</b>جرّب كلمة تانية.</div>';
    }
    function load() {
      page++;
      var key = catId + ':' + page;
      var go = HD_LIST[key] ? Promise.resolve(HD_LIST[key]) : hdGet('/hadeeths/list/?language=ar&category_id=' + encodeURIComponent(catId) + '&page=' + page + '&per_page=20');
      go.then(function (j) {
        HD_LIST[key] = j;
        all = all.concat(j.data || []);
        paint();
        var more = document.getElementById('hdMore');
        if (!more) return;
        var last = (j.meta && j.meta.last_page) ? parseInt(j.meta.last_page, 10) : 1;
        more.innerHTML = page < last ? '<button class="kh-btn kh-new" type="button" id="hdMoreBtn">المزيد</button>' : '';
        var mb = document.getElementById('hdMoreBtn');
        if (mb) mb.addEventListener('click', function () { mb.textContent = 'بيجيب…'; load(); });
      }).catch(function () {
        var box = document.getElementById('hdList');
        if (box && !all.length) box.innerHTML = fail('قائمة الأحاديث مش راضية تيجي دلوقتي.');
      });
    }
    load();
    var q = document.getElementById('hdQ');
    if (q) q.addEventListener('input', function () { filter = q.value.trim(); paint(); });
  }

  function hadithOne(id) {
    var html = '<a class="rd-crumb" href="#/hadith">الأحاديث ' + ico('chev') + '</a>';
    html += '<div id="hdOne">' + loading('بيجيب الحديث…') + '</div>';
    app.innerHTML = html;
    var go = HD_ONE[id] ? Promise.resolve(HD_ONE[id]) : hdGet('/hadeeths/one/?language=ar&id=' + encodeURIComponent(id));
    go.then(function (d) {
      HD_ONE[id] = d;
      var box = document.getElementById('hdOne');
      if (!box) return;
      var saved = hdIsSaved(d.id);
      var hints = Array.isArray(d.hints) ? d.hints : (typeof d.hints === 'string' && d.hints ? [d.hints] : []);
      var h = '<article class="hd-card">';
      h += '<h2 class="hd-title">' + esc(d.title) + '</h2>';
      h += '<p class="hd-text">' + esc(d.hadeeth) + '</p>';
      h += '<div class="hd-tags">' +
        (d.grade ? '<span class="hd-tag">الحكم: ' + esc(d.grade) + '</span>' : '') +
        (d.attribution ? '<span class="hd-tag">المصدر: ' + esc(d.attribution) + '</span>' : '') + '</div>';
      if (d.explanation) h += '<h3 class="hd-h">الشرح</h3><p class="hd-p">' + esc(d.explanation) + '</p>';
      if (hints.length) h += '<h3 class="hd-h">من فوائد الحديث</h3><ul class="hd-ul">' +
        hints.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (d.reference) h += '<h3 class="hd-h">المراجع</h3><p class="hd-ref">' + esc(d.reference) + '</p>';
      h += '<div class="hd-acts"><button class="qn-mini' + (saved ? ' is-on' : '') + '" type="button" id="hdSave">' +
        ico('bookmark') + '<span>' + (saved ? 'محفوظ في مكتبتي' : 'احفظ في مكتبتي') + '</span></button></div>';
      h += '<p class="bx-note">المصدر: موسوعة الحديث <a href="https://hadeethenc.com" target="_blank" rel="noopener">hadeethenc.com</a>.</p>';
      h += '</article>';
      box.innerHTML = h;
      var sb = document.getElementById('hdSave');
      if (sb) sb.addEventListener('click', function () {
        var on = hdToggleSave({ id: d.id, title: d.title, grade: d.grade, attribution: d.attribution });
        sb.className = 'qn-mini' + (on ? ' is-on' : '');
        sb.innerHTML = ico('bookmark') + '<span>' + (on ? 'محفوظ في مكتبتي' : 'احفظ في مكتبتي') + '</span>';
      });
    }).catch(function () {
      var box = document.getElementById('hdOne');
      if (box) box.innerHTML = fail('الحديث مش راضي يجي دلوقتي.');
    });
  }

  /* ---------- مكتبتي ---------- */
  function libraryView() {
    var ay = savedList(), hd = hdSaved();
    var total = ay.length + hd.length;
    var html = viewBar('مكتبتي', total ? arNum(total) + ' عنصر محفوظ' : 'لسه فاضية');
    if (!total) {
      html += '<div class="bx-empty"><b>لا توجد عناصر محفوظة.</b>' +
        'احفظ أي آية من المصحف (اضغط رقم الآية ← حفظ)، أو أي حديث من قسم الأحاديث، وهتلاقيهم هنا.</div>';
      app.innerHTML = html;
      return;
    }
    if (ay.length) {
      html += '<div class="lb-head"><span>الآيات المحفوظة</span><a href="#/saved">الكل</a></div>';
      html += '<div class="sv-list">' + ay.slice(0, 3).map(function (x) {
        var sr = DATA.surahs[x.s - 1] || { name: 'سورة ' + x.s };
        return '<div class="sv-row"><a class="sv-main" href="#/quran/' + x.s + '/' + x.a + '">' +
          '<b>سورة ' + esc(sr.name) + ' · آية ' + arNum(x.a) + '</b>' +
          '<span>' + esc(x.t) + '</span></a></div>';
      }).join('') + '</div>';
    }
    if (hd.length) {
      html += '<div class="lb-head"><span>الأحاديث المحفوظة</span><span>' + arNum(hd.length) + '</span></div>';
      html += '<div class="hd-list">' + hd.map(function (x) {
        return '<div class="sv-row"><a class="sv-main" href="#/hadith/h/' + esc(x.id) + '">' +
          '<b>' + esc(x.grade || 'حديث') + (x.attribution ? ' · ' + esc(x.attribution) : '') + '</b>' +
          '<span class="hd-prev">' + esc(x.title) + '</span></a>' +
          '<button class="sv-del" type="button" data-hdel="' + esc(x.id) + '" aria-label="إزالة">' + ico('close') + '</button></div>';
      }).join('') + '</div>';
    }
    app.innerHTML = html;
    [].forEach.call(document.querySelectorAll('[data-hdel]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-hdel');
        store('noor-hadith', hdSaved().filter(function (x) { return String(x.id) !== String(id); }));
        libraryView();
      });
    });
  }


  /* ---------- التجويد ---------- */
  var TAJ_RE = /\[([a-z])(?::\d+)?\[|\]/g;
  var TAJ_ORDER = ['n', 'p', 'o', 'm', 'q', 'g', 'f', 'a', 'u', 'l', 'h', 's'];
  var tajCache = {};
  function tajOn() { return store('noor-tajweed') === 1; }
  function tajPlain(marked) {
    var out = '', last = 0, m;
    TAJ_RE.lastIndex = 0;
    while ((m = TAJ_RE.exec(marked))) { out += marked.slice(last, m.index); last = TAJ_RE.lastIndex; }
    return out + marked.slice(last);
  }
  function tajWords(marked) {
    var codes = [], plain = '', last = 0, cur = null, m;
    TAJ_RE.lastIndex = 0;
    while ((m = TAJ_RE.exec(marked))) {
      var seg = marked.slice(last, m.index);
      for (var i = 0; i < seg.length; i++) { plain += seg.charAt(i); codes.push(cur); }
      cur = (m[0] === ']') ? null : m[1];
      last = TAJ_RE.lastIndex;
    }
    var tail = marked.slice(last);
    for (var j = 0; j < tail.length; j++) { plain += tail.charAt(j); codes.push(cur); }
    var toks = [], i2 = 0;
    while (i2 < plain.length) {
      if (/\s/.test(plain.charAt(i2))) { i2++; continue; }
      var st = i2;
      while (i2 < plain.length && !/\s/.test(plain.charAt(i2))) i2++;
      var segs = [];
      for (var k = st; k < i2; k++) {
        var c = codes[k], lastSeg = segs[segs.length - 1];
        if (lastSeg && lastSeg.code === c) lastSeg.text += plain.charAt(k);
        else segs.push({ code: c, text: plain.charAt(k) });
      }
      toks.push(segs);
    }
    return toks;
  }
  function tajHtml(marked, only) {
    var toks = tajWords(marked), out = '';
    for (var i = 0; i < toks.length; i++) {
      var segs = toks[i], inner = '';
      for (var j = 0; j < segs.length; j++) {
        var sg = segs[j];
        if (sg.code && (!only || sg.code === only)) inner += '<span class="tj tj-' + sg.code + '">' + esc(sg.text) + '</span>';
        else inner += esc(sg.text);
      }
      out += '<span class="qn-w2">' + inner + '</span> ';
    }
    return out;
  }
  function localTaj(n) {
    var all = window.QURAN_TAJWEED;
    if (!all || !all[String(n)]) return null;
    var map = {};
    all[String(n)].forEach(function (a, i) { map[i + 1] = a[0]; });
    return map;
  }
  function loadTajText(n) {
    if (tajCache[n]) return Promise.resolve(tajCache[n]);
    var local = localTaj(n);
    if (local) { tajCache[n] = local; return Promise.resolve(local); }
    if (!navigator.onLine) return Promise.reject(new Error('offline'));
    return api('https://api.alquran.cloud/v1/surah/' + n + '/quran-tajweed', 20000).then(function (j) {
      var map = {};
      (j.data.ayahs || []).forEach(function (a) { map[a.numberInSurah] = a.text; });
      tajCache[n] = map;
      return map;
    });
  }


  var MATN_ORDER = ['makharij', 'sifat', 'waqf'];
  function matnLesson(key) {
    var src = (DATA.matn || {}).source || {};
    var c = ((DATA.matn || {}).chapters || {})[key];
    var html = '<a class="rd-crumb" href="#/tajweed">التجويد ' + ico('chev') + '</a>';
    if (!c) { app.innerHTML = html + '<div class="bx-empty"><b>الباب مش موجود</b></div>'; return; }
    html += '<div class="rd-head"><h1>' + esc(c.title) + '</h1><p>' + arNum(c.couplets.length) + ' بيتًا · من ' + esc(src.name || '') + '</p></div>';
    html += '<div class="mt-wrap">' + c.couplets.map(function (x) {
      return '<div class="mt-item">' +
        '<div class="mt-bayt"><span>' + esc(x[0]) + '</span><span>' + esc(x[1]) + '</span></div>' +
        '<div class="mt-sh">شرح مبسّط: ' + esc(x[2]) + '</div></div>';
    }).join('') + '</div>';
    html += '<p class="bx-note">المتن كما هو: ' + esc(src.name || '') + ' — ' + esc(src.edition || '') +
      '. <a href="' + esc(src.url || '#') + '" target="_blank" rel="noopener">الرابط</a>. الشرح تحت كل بيت بكلامنا وموضّح إنه شرح، والمتن نفسه منقول كما هو.</p>';
    app.innerHTML = html;
  }

  function tajweedView() {
    var html = viewBar('التجويد', 'أحكام بأمثلة من المصحف');
    html += '<p class="bx-note" style="margin:0 2px 10px">الأمثلة كلها آيات حقيقية من المصحف، والألوان جاية من طبعة المصحف المجوّد (Al Quran Cloud). اضغط على أي حكم تشوف أمثلته.</p>';
    html += '<div class="tj-legend">' + TAJ_ORDER.map(function (c) {
      var r = (DATA.tajweed || {})[c];
      if (!r) return '';
      return '<span class="tj-leg"><i class="tj-dot tj-' + c + '"></i>' + esc(r.name) + '</span>';
    }).join('') + '</div>';
    html += '<div class="bx-list">' + TAJ_ORDER.map(function (c, i) {
      var r = (DATA.tajweed || {})[c];
      if (!r) return '';
      return '<a class="bx-row" href="#/tajweed/r/' + c + '">' +
        '<span class="bx-row-num">' + arNum(i + 1) + '</span>' +
        '<span class="bx-row-main"><b>' + esc(r.name) + '</b><span>' + esc(r.note) + '</span></span>' +
        '<span class="bx-row-chev">' + ico('chev') + '</span></a>';
    }).join('') + '</div>';
    html += '<div class="bx-secttl"><h2>من متن المقدمة الجزرية</h2></div>';
    html += '<div class="bx-list">' + MATN_ORDER.map(function (k, i) {
      var c = ((DATA.matn || {}).chapters || {})[k];
      if (!c) return '';
      return '<a class="bx-row" href="#/tajweed/m/' + k + '">' +
        '<span class="bx-row-num">' + arNum(TAJ_ORDER.length + i + 1) + '</span>' +
        '<span class="bx-row-main"><b>' + esc(c.title) + '</b><span>' + arNum(c.couplets.length) + ' بيتًا من المتن</span></span>' +
        '<span class="bx-row-chev">' + ico('chev') + '</span></a>';
    }).join('') + '</div>';
    html += '<p class="bx-note">المتن من «المقدمة الجزرية» لابن الجزري، والنص من ويكي مصدر. الشرح المبسّط تحت كل بيت من عندنا ومكتوب إنه شرح.</p>';
    app.innerHTML = html;
  }

  function tajweedRule(code) {
    var r = (DATA.tajweed || {})[code];
    var html = '<a class="rd-crumb" href="#/tajweed">التجويد ' + ico('chev') + '</a>';
    if (!r) { app.innerHTML = html + '<div class="bx-empty"><b>الحكم مش موجود</b></div>'; return; }
    html += '<div class="rd-head"><h1>' + esc(r.name) + '</h1><p>' + esc(r.note) + '</p></div>';
    html += '<div class="tj-ex-wrap">' + r.ex.map(function (x) {
      var sr = DATA.surahs[x.s - 1] || { name: 'سورة ' + x.s };
      return '<div class="tj-ex">' +
        '<div class="tj-ex-t">' + tajHtml(x.t, code) + '</div>' +
        '<a class="tj-ex-r" href="#/quran/' + x.s + '/' + x.a + '">سورة ' + esc(sr.name) + ' · آية ' + arNum(x.a) + '</a>' +
        '</div>';
    }).join('') + '</div>';
    html += '<p class="bx-note">المثال معروض بالنص المجوّد من طبعة المصحف المجوّد (Al Quran Cloud / quran-tajweed)، واللون هنا للحكم المختار بس.</p>';
    app.innerHTML = html;
  }


  /* ---------- استكشف ---------- */
  var EXPLORE_AYAT = [
    { s: 2, a: 255, t: 'آية الكرسي', n: 'أعظم آية في القرآن' },
    { s: 2, a: 285, t: 'خواتيم سورة البقرة', n: 'من قرأها في ليلة كفتاه' },
    { s: 1, a: 1, t: 'سورة الفاتحة', n: 'أمّ الكتاب' },
    { s: 18, a: 1, t: 'سورة الكهف', n: 'نور بين الجمعتين' },
    { s: 36, a: 1, t: 'سورة يس', n: 'قلب القرآن' },
    { s: 55, a: 1, t: 'سورة الرحمن', n: 'عروس القرآن' },
    { s: 56, a: 1, t: 'سورة الواقعة', n: 'من قرأها كل ليلة' },
    { s: 67, a: 1, t: 'سورة الملك', n: 'المانعة من عذاب القبر' },
    { s: 112, a: 1, t: 'سورة الإخلاص', n: 'تعدل ثلث القرآن' },
    { s: 113, a: 1, t: 'سورة الفلق', n: 'من المعوذتين' },
    { s: 114, a: 1, t: 'سورة الناس', n: 'من المعوذتين' },
    { s: 2, a: 201, t: 'دعاء الدنيا والآخرة', n: 'ربنا آتنا في الدنيا حسنة' }
  ];
  function exploreView() {
    var html = viewBar('استكشف', 'آيات يكثر قراءتها وكل أقسام التطبيق');
    html += '<p class="bx-note" style="margin:0 2px 10px">آيات وسور يكثر الناس قراءتها، وكل قسم في التطبيق في مكان واحد. مفيش نص مكتوب من عندنا — كله من المصحف.</p>';
    html += '<div class="bx-secttl"><h2>سور وآيات يكثر قراءتها</h2></div>';
    html += '<div class="bx-list">' + EXPLORE_AYAT.map(function (x) {
      var sr = DATA.surahs[x.s - 1] || { name: 'سورة ' + x.s };
      return '<a class="bx-row" href="#/quran/' + x.s + '/' + x.a + '">' +
        '<span class="bx-row-num">' + pad(x.s) + '</span>' +
        '<span class="bx-row-main"><b>' + esc(x.t) + '</b><span>' + esc(x.n) + ' · ' + esc(sr.name) + ' ' + arNum(x.a) + '</span></span>' +
        '<span class="bx-row-chev">' + ico('chev') + '</span></a>';
    }).join('') + '</div>';
    html += '<div class="bx-secttl"><h2>مواضيع في القرآن</h2></div>';
    html += '<div class="bx-chips">' + (DATA.duas || []).slice(0, 12).map(function (d, i) {
      return '<a class="qn-chip" href="#/duas/' + i + '">' + esc(d.title) + '</a>';
    }).join('') + '</div>';
    html += '<div class="bx-secttl"><h2>كل الأقسام</h2></div>';
    html += '<nav class="bx-grid">' + [
      { href: '#/quran', icon: 'quran', title: 'المصحف', sub: 'قراءة وسماع' },
      { href: '#/hadith', icon: 'scroll', title: 'الأحاديث', sub: 'أبواب وأحاديث' },
      { href: '#/tajweed', icon: 'scroll', title: 'التجويد', sub: 'أحكام بأمثلة' },
      { href: '#/adhkar', icon: 'moon', title: 'الأذكار', sub: 'صباح ومساء' },
      { href: '#/duas', icon: 'dua', title: 'الأدعية', sub: 'من القرآن' },
      { href: '#/times', icon: 'clock', title: 'المواقيت', sub: 'مواقيت اليوم' },
      { href: '#/khatma', icon: 'book', title: 'الختمة', sub: 'ورد يومي' },
      { href: '#/tasbih', icon: 'beads', title: 'السبحة', sub: 'عدّ التسبيح' },
      { href: '#/radio', icon: 'radio', title: 'الإذاعة', sub: 'بث مباشر' },
      { href: '#/saved', icon: 'bookmark', title: 'المحفوظات', sub: 'آياتك' },
      { href: '#/library', icon: 'shelf', title: 'مكتبتي', sub: 'كل المحفوظ' },
      { href: '#/sources', icon: 'info', title: 'المصادر', sub: 'مصدر كل محتوى' }
    ].map(function (c) {
      return '<a class="bx-card" href="' + c.href + '"><span class="bx-card-ico">' + ico(c.icon) + '</span><b>' + esc(c.title) + '</b><span>' + esc(c.sub) + '</span></a>';
    }).join('') + '</nav>';
    app.innerHTML = html;
  }


  /* ---------- اختبر حفظك (ألعاب من نص القرآن نفسه) ---------- */
  var GAME_POOL = [1, 2, 3, 4, 12, 18, 19, 23, 36, 55, 56, 67, 78, 87, 91, 93, 99, 103, 108, 112, 113, 114];
  var gameCache = {};
  function gameSurah(n) {
    if (gameCache[n]) return Promise.resolve(gameCache[n]);
    return api('https://api.alquran.cloud/v1/surah/' + n + '/quran-uthmani', 20000).then(function (j) {
      var ay = j.data.ayahs.map(function (a) {
        return { n: a.numberInSurah, text: a.text.replace(/\ufeff/g, '').replace(/\s+/g, ' ').trim() };
      });
      gameCache[n] = ay;
      return ay;
    });
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function gameBest() { return store('noor-game-best') || { fill: 0, surah: 0 }; }
  function gameSaveBest(mode, score, total) {
    var b = gameBest();
    if (total && (b[mode] || 0) < score) { b[mode] = score; store('noor-game-best', b); }
  }

  function gamesView() {
    var b = gameBest();
    var html = viewBar('اختبر حفظك', 'أسئلة من نص القرآن نفسه');
    html += '<p class="bx-note" style="margin:0 2px 10px">الأسئلة بتتولّد من آيات المصحف نفسها، والإجابة الصح هي نص الآية اللي بعدها — مفيش سؤال مكتوب من عندنا.</p>';
    html += '<div class="gm-cards">' +
      '<a class="gm-card" href="#/games/play/fill"><b>أكمل الآية</b><span>يظهر أول الآية، وتختار تكملتها الصح من ٣</span>' +
        (b.fill ? '<em>أحسن نتيجة: ' + arNum(b.fill) + ' من ٨</em>' : '') + '</a>' +
      '<a class="gm-card" href="#/games/play/surah"><b>من أي سورة؟</b><span>آية من المصحف، وتختار السورة الصح من ٤</span>' +
        (b.surah ? '<em>أحسن نتيجة: ' + arNum(b.surah) + ' من ٨</em>' : '') + '</a>' +
      '</div>';
    app.innerHTML = html;
  }

  function gamePlay(mode) {
    var TOTAL = 8;
    app.innerHTML = '<a class="rd-crumb" href="#/games">اختبر حفظك ' + ico('chev') + '</a>' +
      '<div id="gmBox">' + loading('بيجهّز الأسئلة…') + '</div>';
    var surahs = shuffle(GAME_POOL).slice(0, 4);
    Promise.all(surahs.map(function (n) { return gameSurah(n).then(function (a) { return { n: n, ay: a }; }).catch(function () { return null; }); }))
      .then(function (res) {
        var pool = res.filter(Boolean);
        if (pool.length < 2) throw new Error('no data');
        var qs = [];
        var guard = 0;
        while (qs.length < TOTAL && guard++ < 200) {
          var s1 = pick(pool);
          var cand = s1.ay.filter(function (a) { return a.text.split(' ').length >= 7 && !(s1.n !== 1 && a.text.indexOf('بِسْمِ') === 0); });
          if (!cand.length) continue;
          var a1 = pick(cand);
          var words = a1.text.split(' ');
          var cut = Math.max(3, Math.floor(words.length / 2));
          var head = words.slice(0, cut).join(' ');
          var tail = words.slice(cut).join(' ');
          if (mode === 'fill') {
            var wrong = [];
            var g2 = 0;
            while (wrong.length < 2 && g2++ < 60) {
              var s2 = pick(pool);
              var a2 = pick(s2.ay);
              var w2 = a2.text.split(' ');
              if (w2.length < 4) continue;
              var t2 = w2.slice(Math.max(1, Math.floor(w2.length / 2))).join(' ');
              if (t2 === tail || wrong.indexOf(t2) !== -1) continue;
              wrong.push(t2);
            }
            if (wrong.length < 2) continue;
            qs.push({ kind: 'fill', head: head, tail: tail, opts: shuffle([tail].concat(wrong)), s: s1.n, a: a1.n });
          } else {
            var others = shuffle(GAME_POOL.filter(function (x) { return x !== s1.n; })).slice(0, 3);
            if (others.length < 3) continue;
            qs.push({
              kind: 'surah', head: words.slice(0, Math.min(6, words.length)).join(' ') + ' …',
              tail: '', opts: shuffle([s1.n].concat(others)).map(function (n) { return DATA.surahs[n - 1].name; }),
              right: DATA.surahs[s1.n - 1].name, s: s1.n, a: a1.n
            });
          }
        }
        if (!qs.length) throw new Error('no questions');
        runGame(mode, qs, TOTAL);
      })
      .catch(function () {
        var b = document.getElementById('gmBox');
        if (b) b.innerHTML = fail('الأسئلة مش راضية تتجهّز دلوقتي — اتأكد من النت وجرّب تاني.');
      });
  }

  function runGame(mode, qs, TOTAL) {
    var i = 0, score = 0;
    function draw() {
      var box = document.getElementById('gmBox');
      if (!box) return;
      if (i >= qs.length) {
        var pct = Math.round(score / qs.length * 100);
        gameSaveBest(mode, score, qs.length);
        box.innerHTML = '<div class="gm-result">' +
          '<div class="gm-score">' + arNum(score) + ' / ' + arNum(qs.length) + '</div>' +
          '<p class="gm-verdict">' + (pct >= 80 ? 'ما شاء الله، حفظك قوي.' : (pct >= 50 ? 'كويس، وتقدر توصل لأحسن.' : 'محتاج مراجعة شوية، والمراجعة نور.')) + '</p>' +
          '<div class="gm-acts"><a class="kh-btn kh-btn-g" href="#/games/play/' + mode + '">العب تاني</a>' +
          '<a class="kh-btn" href="#/games">الألعاب</a></div>' +
          '<p class="bx-note">النتيجة محفوظة على جهازك: ' + arNum(Math.max(score, gameBest()[mode] || 0)) + ' من ' + arNum(qs.length) + ' كأحسن نتيجة.</p>' +
          '</div>';
        return;
      }
      var q = qs[i];
      box.innerHTML = '<div class="gm-head"><span>سؤال ' + arNum(i + 1) + ' من ' + arNum(qs.length) + '</span>' +
        '<span>' + arNum(score) + ' صح</span></div>' +
        '<div class="gm-bar"><i style="width:' + Math.round(i / qs.length * 100) + '%"></i></div>' +
        '<div class="gm-verse">' + esc(q.head) + (q.tail ? ' <span class="gm-gap">…</span>' : '') + '</div>' +
        '<div class="gm-opts">' + q.opts.map(function (o, k) {
          return '<button class="gm-opt" type="button" data-o="' + k + '">' + esc(o) + '</button>';
        }).join('') + '</div>' +
        '<p class="gm-fb" id="gmFb"></p>';
      [].forEach.call(box.querySelectorAll('[data-o]'), function (btn) {
        btn.addEventListener('click', function () {
          var val = q.opts[parseInt(btn.getAttribute('data-o'), 10)];
          var right = q.kind === 'fill' ? q.tail : q.right;
          var ok = val === right;
          [].forEach.call(box.querySelectorAll('[data-o]'), function (b2) { b2.disabled = true; });
          btn.classList.add(ok ? 'is-ok' : 'is-no');
          if (!ok) {
            [].forEach.call(box.querySelectorAll('[data-o]'), function (b2) {
              if (b2.textContent === right) b2.classList.add('is-ok');
            });
          }
          if (ok) score++;
          var fb = document.getElementById('gmFb');
          if (fb) fb.innerHTML = (ok ? 'صح ✓' : 'الصح: ' + esc(right)) +
            ' — <a href="#/quran/' + q.s + '/' + q.a + '">سورة ' + esc(DATA.surahs[q.s - 1].name) + ' · آية ' + arNum(q.a) + '</a>';
          setTimeout(function () { i++; draw(); }, ok ? 900 : 1900);
        });
      });
    }
    draw();
  }


  /* ---------- حالة الاتصال ---------- */
  var netDown = false, netDownTimer = null;
  function isDown() { return !navigator.onLine || netDown; }
  function netFail() {
    netDown = true;
    netBar();
  /* نضمن إن ملف المصحف اتحفظ في كاش الـservice worker (أول زيارة بتسبق سيطرة الـSW) */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(function () {
      if (!navigator.onLine) return;
      fetch('quran-offline.js?v=33', { cache: 'reload' }).catch(function () {});
    });
  }
  setTimeout(function () {
    if (!navigator.onLine || window.QURAN_TAJWEED) return;
    var t = document.createElement('script');
    t.src = 'quran-tajweed-offline.js?v=33';
    t.async = true;
    document.head.appendChild(t);
  }, 5000);
    if (netDownTimer) clearTimeout(netDownTimer);
    netDownTimer = setTimeout(function () { netDown = false; netBar(); }, 60000);
  }
  function netBar() {
    var b = document.getElementById('netBar');
    if (!b) {
      b = document.createElement('div');
      b.id = 'netBar';
      b.className = 'bx-netbar';
      b.setAttribute('role', 'status');
      document.body.appendChild(b);
    }
    b.hidden = !isDown();
    b.innerHTML = '<span>مفيش نت — التطبيق شغال من النسخة المحفوظة على جهازك. الراديو والتلاوات اللي مش منزّلة ومواقيت اليوم الجديدة محتاجة نت.</span>';
    return b;
  }
  function offlineNote(msg) {
    if (!isDown()) return '';
    return '<p class="bx-note warn">' + esc(msg || 'محتاج نت — انت أوفلاين دلوقتي.') + '</p>';
  }

  /* ---------- رمضان ---------- */
  function rmData() { return (typeof DATA !== 'undefined' && DATA.ramadan) ? DATA.ramadan : null; }
  /* فرق أيام تقويمية بتوقيت القاهرة: بنحوّل تاريخ النهارده (سنة/شهر/يوم في القاهرة) لـUTC،
     فالفرق مايتأثرش بساعة الجهاز ولا بالتوقيت الصيفي */
  function rmDiff(iso, nowMs) {
    var p = String(iso).split('-');
    return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - cairoDayNum(nowMs)) / 86400000);
  }
  function rmDayIdx(nowMs) { return Math.floor(cairoDayNum(nowMs) / 86400000); }
  function rmFmt(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        .format(new Date(iso + 'T00:00:00'));
    } catch (e) { return iso; }
  }
  function rmState() {
    var r = rmData(); if (!r) return null;
    var d = rmDiff(r.start);
    if (d > 0) return { phase: 'before', days: d };
    if (d > -r.days) return { phase: 'during', day: 1 - d, left: r.days + d };
    return { phase: 'after', days: rmDiff(r.nextStart) };
  }
  function rmParts() {
    var r = rmData(), st = rmState();
    if (!r || !st) return null;
    if (st.phase === 'before') {
      var when = 'يبدأ ' + rmFmt(r.start);
      if (st.days <= 2) when += ' — الموعد تقريبي، ممكن يبقى يوم قبل أو يوم بعد حسب رؤية الهلال';
      return { sig: 'b' + st.days, num: arNum(st.days), unit: st.days === 1 ? 'يوم باقي' : 'يوم باقي', when: when };
    }
    if (st.phase === 'during') {
      var left = st.left - 1;
      return { sig: 'd' + st.day, num: arNum(st.day), unit: 'يوم من رمضان',
        when: left > 0 ? 'باقي ' + arNum(left) + ' يوم على العيد (تقديرًا)'
          : 'العيد بكرة أو اللي بعده حسب رؤية الهلال' };
    }
    return { sig: 'a' + st.days, num: arNum(st.days), unit: 'يوم على رمضان ' + arNum(r.nextYear),
      when: 'يبدأ ' + rmFmt(r.nextStart) };
  }
  function rmCard() {
    var r = rmData(), p = rmParts();
    if (!r || !p) return '';
    return '<a class="rm-card rm-compact" id="rmCard" data-sig="' + p.sig + '" href="#/ramadan" ' +
      'aria-label="رمضان ' + arNum(r.hijriYear) + ' — افتح صفحة رمضان">' +
      '<span class="rm-txt">' +
      '<span class="rm-kicker">رمضان ' + arNum(r.hijriYear) + '</span>' +
      '<span class="rm-line"><b class="rm-big">' + p.num + '</b><span class="rm-unit">' + esc(p.unit) + '</span></span>' +
      '<span class="rm-when" id="rmWhen">' + esc(p.when) + '</span>' +
      '<span class="rm-cal">التقويم: ' + esc(r.cal.name) + ' عبر Aladhan (' + esc(r.cal.method) + ')' + (r.eg ? '، ويتوافق معه ' + esc(r.eg.inst) + ' على ' + esc(r.eg.startLabel) : '') + ' — حسابي، وبداية الشهر الفعلية برؤية الهلال.</span>' +
      '</span>' +
      '<span class="rm-moon" aria-hidden="true">' + ico('moon') + '</span>' +
      '<span class="rm-go" aria-hidden="true">' + ico('chev') + '</span></a>';
  }
  var rmClock = null;
  function rmRefresh() {
    var el = document.getElementById('rmCard');
    if (!el) return;
    var p = rmParts();
    if (!p || el.getAttribute('data-sig') === p.sig) return;
    var box = document.createElement('div');
    box.innerHTML = rmCard();
    var fresh = box.firstChild;
    if (fresh) el.parentNode.replaceChild(fresh, el);
  }
  function rmStartClock() {
    if (rmClock) return;
    rmClock = setInterval(rmRefresh, 30000);
  }
  function ramadanView() {
    var r = rmData();
    if (!r) return notFound();
    var p = rmParts();
    var html = viewBar('رمضان ' + arNum(r.hijriYear), 'العدّ التنازلي ومحتوى الشهر بمصادره');
    html += '<div class="rm-card rm-page">' +
      '<div class="rm-top"><div>' +
      '<span class="rm-kicker">رمضان ' + arNum(r.hijriYear) + ' هـ</span>' +
      '<div class="rm-num"><b>' + p.num + '</b><span>' + esc(p.unit) + '</span></div></div>' +
      '<span class="rm-moon" aria-hidden="true">' + ico('moon') + '</span></div>' +
      '<p class="rm-when">' + esc(p.when) + '</p></div>';
    html += '<section class="bx-panel"><h3>التقويم وطريقة الحساب</h3>' +
      '<p>أول رمضان ' + arNum(r.hijriYear) + ': <b>' + esc(rmFmt(r.start)) + '</b> — ' + esc(r.cal.name) +
      ' عبر <a href="' + esc(r.cal.link) + '" target="_blank" rel="noopener">Aladhan</a> (طريقة ' + esc(r.cal.method) + ').</p>' +
      (r.eg ? '<p>ويتوافق معه ' + esc(r.eg.inst) + ': أول أيام رمضان ' + arNum(r.hijriYear) + ' الاثنين ' + esc(r.eg.startLabel) +
        '، وهلال الشهر يولد ' + esc(r.eg.crescent) + '، وتستطلع دار الإفتاء المصرية الهلال يوم الأحد ' + esc(r.eg.sighting) +
        ' (<a href="' + esc(r.eg.sources[0].url) + '" target="_blank" rel="noopener">' + esc(r.eg.sources[0].name) + '، ' + esc(r.eg.sources[0].date) + '</a>' +
        ' · <a href="' + esc(r.eg.sources[1].url) + '" target="_blank" rel="noopener">' + esc(r.eg.sources[1].date) + '</a>).</p>' : '') +
      '<p>آخر يوم تقديرًا: ' + esc(rmFmt(r.end)) + '، وبداية شوال (العيد): ' + esc(rmFmt(r.eid)) + '.</p>' +
      '<p class="rm-src">التقويم حسابي، وبداية الشهر الفعلية تُعلن برؤية الهلال، فقد تختلف يومًا قبل أو بعد. رمضان ' +
      arNum(r.nextYear) + ' يبدأ تقديرًا ' + esc(rmFmt(r.nextStart)) + '.</p></section>';
    html += '<div class="bx-secttl"><h2>أحاديث الشهر</h2></div>';
    r.hadiths.forEach(function (h) {
      html += '<section class="bx-panel"><h3>' + esc(h.theme) + '</h3>' +
        '<p class="rm-t">' + esc(h.t) + '</p>' +
        '<p class="rm-src">' + (h.a ? esc(h.a) + ' — ' : '') + esc((h.rAll || [h.r]).join(' · ')) +
        ' · ' + esc(h.g) + ' · <a href="' + esc(h.link) + '" target="_blank" rel="noopener">hadeethenc</a></p></section>';
    });
    html += '<div class="bx-secttl"><h2>أدعية</h2></div>';
    r.duas.forEach(function (q) {
      html += '<section class="bx-panel">' +
        '<p class="rm-t rm-q">' + esc(q.t) + '</p>' +
        '<p class="rm-src">' + (q.kind === 'quran'
          ? 'سورة ' + esc(q.surah) + ' · آية ' + arNum(q.a) + ' — نص المصحف: Al Quran Cloud (quran-uthmani)'
          : esc(q.src) + ' — hisnmuslim.com') + '</p></section>';
    });
    html += '<section class="bx-panel"><h3>مصادر محتوى رمضان</h3>' +
      '<p>التقويم: ' + esc(r.cal.name) + ' عبر Aladhan' + (r.eg ? '، و' + esc(r.eg.inst) + ' عبر <a href="' + esc(r.eg.sources[0].url) + '" target="_blank" rel="noopener">بوابة البلد (' + esc(r.eg.sources[0].date) + '</a> و<a href="' + esc(r.eg.sources[1].url) + '" target="_blank" rel="noopener">' + esc(r.eg.sources[1].date) + '</a>)' : '') + '. الأحاديث ودرجاتها: hadeethenc.com. الآيات: Al Quran Cloud (quran-uthmani). الدعاء المأثور: حصن المسلم عبر hisnmuslim.com.</p></section>';
    app.innerHTML = html;
  }

  /* ---------- معلومة اليوم ---------- */
  function dailyItem() {
    var arr = DATA.daily || [];
    if (!arr.length) return null;
    var days = Math.floor(Date.now() / 86400000);
    return arr[days % arr.length];
  }
  function dailyCard() {
    var it = dailyItem();
    if (!it) return '';
    return '<a class="dl-card" href="#/hadith/h/' + esc(it.id) + '">' +
      '<span class="dl-lbl">معلومة اليوم</span>' +
      '<b class="dl-t">' + esc(it.t) + '</b>' +
      '<span class="dl-m">' + esc(it.g) + ' · ' + esc(it.a) + '</span>' +
      '<span class="dl-r">' + esc(it.r) + '</span>' +
      '<span class="dl-go">اقرأ الحديث كامل ' + ico('chev') + '</span></a>';
  }

  /* ---------- sources ---------- */
  function sourcesView() {
    var html = viewBar('المصادر', 'مصدر كل محتوى');
    html += '<p class="bx-explainer">كل حاجة في التطبيق جاية من مصدر منشور، ومكتوب هنا. مفيش نص ديني مكتوب من عندنا.</p>';
    html += '<section class="bx-panel"><h3>نص المصحف</h3><p>رسم عثماني من <a href="https://alquran.cloud" target="_blank" rel="noopener">Al Quran Cloud</a> (طبعة quran-uthmani).</p></section>';
    html += '<section class="bx-panel"><h3>التلاوات</h3><p>ملفات كاملة لكل سورة من <a href="https://mp3quran.net" target="_blank" rel="noopener">mp3quran.net</a>، بعدد ' + DATA.reciters.length + ' قارئ.</p></section>';
    html += '<section class="bx-panel"><h3>التفسير</h3><p>' + TAFSIRS.map(function (t) {
      return esc(t.name) + ' (' + esc(t.srcName) + ')';
    }).join('، ') + '. كل تفسير منهم اتقاس على ٦٢٣٦ آية، ومفيش آية بترجع فاضية. النصوص من ' +
      '<a href="https://alquran.cloud" target="_blank" rel="noopener">Al Quran Cloud</a> و' +
      '<a href="https://quran.com" target="_blank" rel="noopener">Quran.com</a>، والآيات اللي مصدرها الأساسي مافيهوش نصها ' +
      'بتتاخد من نسخة <a href="https://github.com/spa5k/tafsir_api" target="_blank" rel="noopener">tafsir_api</a> لنفس الكتاب.</p></section>';
    html += '<section class="bx-panel"><h3>صوت الكلمات</h3><p>لكل كلمة ملف صوتي من <a href="https://quran.com" target="_blank" rel="noopener">Quran.com</a> (audio.qurancdn.com)، بنفس ترقيم كلمات الآية.</p></section>';
    html += '<section class="bx-panel"><h3>التجويد</h3><p>نص المصحف المجوّد وألوان الأحكام من طبعة <span dir="ltr">quran-tajweed</span> على <a href="https://alquran.cloud" target="_blank" rel="noopener">Al Quran Cloud</a>، والأمثلة آيات حقيقية منها.</p></section>';
    html += '<section class="bx-panel"><h3>متن التجويد</h3><p>«المقدمة الجزرية» لابن الجزري، والنص من <a href="https://ar.wikisource.org/wiki/الجزرية" target="_blank" rel="noopener">ويكي مصدر</a>، مع شرح مبسّط من عندنا تحت كل بيت.</p></section>';
    html += '<section class="bx-panel"><h3>الأحاديث ومعلومة اليوم</h3><p>من <a href="https://hadeethenc.com" target="_blank" rel="noopener">موسوعة الحديث (hadeethenc.com)</a> — النص والحكم والمصدر والمراجع زي ما هي. معلومة اليوم بتختار من الأحاديث اللي حكمها «صحيح» بس، وبتعرض الكتاب والرقم معاها.</p></section>';
    html += '<section class="bx-panel"><h3>الأذكار</h3><p>من «حصن المسلم» عبر <a href="https://www.hisnmuslim.com" target="_blank" rel="noopener">hisnmuslim.com</a>. النص بس، من غير صوت.</p></section>';
    html += '<section class="bx-panel"><h3>الأدعية</h3><p>آيات قرآنية بنص المصحف من Al Quran Cloud، مختارة حسب الموضوع.</p></section>';
    html += '<section class="bx-panel"><h3>نص المصحف بدون نت</h3><p>نص القرآن كامل (١١٤ سورة) محفوظ مع التطبيق من <a href="https://alquran.cloud" target="_blank" rel="noopener">Al Quran Cloud</a> — رواية حفص، نسخة quran-uthmani، وبيتحمّل مرة واحدة مع التطبيق ويفتح من غير نت. ملف ألوان التجويد بيتحمّل في الخلفية بعد أول فتح.</p></section>';
    html += '<section class="bx-panel"><h3>رمضان</h3><p>التقويم من <a href="https://aladhan.com" target="_blank" rel="noopener">Aladhan</a> (أم القرى، طريقة HJCoSA)، ومتوافق مع الحسابات الفلكية لـ<a href="https://www.elbalad.news/7224997" target="_blank" rel="noopener">المعهد القومي للبحوث الفلكية والجيوفيزيقية</a> (بوابة البلد، ٢٠ و٢٣ ديسمبر ٢٠٢٦)، والأحاديث ودرجاتها من <a href="https://hadeethenc.com" target="_blank" rel="noopener">hadeethenc.com</a>، والآيات من Al Quran Cloud (quran-uthmani)، والدعاء المأثور من حصن المسلم.</p></section>';
    html += '<section class="bx-panel"><h3>مواقيت الصلاة</h3><p>من <a href="https://aladhan.com" target="_blank" rel="noopener">Aladhan</a> — طريقة الحساب: الهيئة المصرية العامة للمساحة (method 5)، لكل مدينة بإحداثياتها.</p></section>';
    html += '<section class="bx-panel"><h3>الإذاعة</h3><p>إذاعة القرآن الكريم من القاهرة عبر <a href="https://www.radiojar.com" target="_blank" rel="noopener">RadioJar</a>، وإذاعتا الترتيل والتفسير من <a href="https://qurango.net" target="_blank" rel="noopener">Qurango</a>.</p></section>';
    html += '<section class="bx-panel"><h3>الألعاب</h3><p>أسئلة «اختبر حفظك» بتتولّد من نص المصحف نفسه، والإجابة الصح هي نص الآية اللي بعدها.</p></section>';
    app.innerHTML = html;
  }

  /* ---------- theme / install ---------- */
  function themeView() {
    var cur = currentTheme();
    var html = viewBar('شكل التطبيق', 'اختيارك بيتحفظ على جهازك');
    html += '<p class="bx-explainer">أربع أشكال. الاختيار بيتحفظ في المتصفح، والتطبيق مش بيقلب لوحده بالليل.</p>';
    html += '<div class="bx-themes">' + THEMES.map(function (t) {
      return '<button class="bx-theme" type="button" data-theme-pick="' + t.id + '" aria-pressed="' + (t.id === cur) + '">' +
        '<span class="bx-swatch" style="background:' + t.swatch + '"></span><span><b>' + esc(t.name) + '</b><small>' + esc(t.note) + '</small></span></button>';
    }).join('') + '</div>';
    app.innerHTML = html;
  }

  /* ---------- install ---------- */
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function platform() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }
  function iosBrowserName() {
    var ua = navigator.userAgent || '';
    if (/CriOS/i.test(ua)) return 'chrome';
    if (/FxiOS/i.test(ua)) return 'firefox';
    if (/EdgiOS/i.test(ua)) return 'edge';
    if (/OPiOS|OPR/i.test(ua)) return 'opera';
    return 'safari';
  }
  function svgShare() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5"/><path d="M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7"/></svg>';
  }
  function svgAddHome() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
  }
  function svgAddBtn() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  }

  function installView() {
    var p = platform(), stand = isStandalone(), canPrompt = !!INSTALL.prompt;
    var html = viewBar('تثبيت التطبيق', 'زي أي تطبيق على الشاشة');

    if (stand) {
      html += '<section class="bx-panel bx-installed"><span class="bx-installed-ico">' + svgAddBtn() + '</span>' +
        '<h3>التطبيق مثبّت على جهازك</h3>' +
        '<p>انت بتستخدم النسخة المثبّتة دلوقتي. تقدر تقفلها من زرار الشاشة الرئيسية زي أي تطبيق تاني.</p></section>';
      app.innerHTML = html;
      return;
    }

    if (p === 'ios') {
      var br = iosBrowserName();
      html += '<section class="bx-panel">';
      if (br !== 'safari') {
        html += '<h3>لازم تفتحه في سفاري</h3><p>التثبيت على الآيفون بيتم من سفاري بس. المتصفح اللي انت فاتح بيه دلوقتي (' +
          (br === 'chrome' ? 'كروم' : br === 'firefox' ? 'فايرفوكس' : br === 'edge' ? 'إيدج' : 'متصفح تاني') +
          ') مش بيعرض خيار «إضافة إلى الشاشة الرئيسية». افتح الرابط ده في سفاري وجرّب تاني.</p>';
      } else {
        html += '<h3>التثبيت على الآيفون من سفاري</h3><p>سفاري مش بيسمح للموقع يثبّت نفسه بزرار. التثبيت بيتم من قائمة المشاركة في سفاري، والخطوات دي بالترتيب:</p>';
      }
      html += '<ol class="bx-ios-steps">' +
        '<li><span class="bx-ios-ico">' + svgShare() + '</span><div><b>دوس على زرار المشاركة</b><span>المربع اللي فيه سهم لفوق، في شريط سفاري تحت (أو فوق على الآيباد).</span></div></li>' +
        '<li><span class="bx-ios-ico">' + svgAddHome() + '</span><div><b>اختار «إضافة إلى الشاشة الرئيسية»</b><span>بتلاقيها في القائمة بعد ما تنزل شوية. اسمها بالإنجليزي «Add to Home Screen».</span></div></li>' +
        '<li><span class="bx-ios-ico">' + svgAddBtn() + '</span><div><b>دوس «إضافة»</b><span>فوق على الشمال. الأيقونة هتظهر على شاشتك باسم «بصمة خير».</span></div></li>' +
        '</ol>';
      html += '<p class="bx-note" style="margin-top:12px">على الآيفون مفيش زرار بيثبّت التطبيق لوحده — دي طريقة سفاري الوحيدة.</p>';
      html += '</section>';
      app.innerHTML = html;
      return;
    }

    // android / desktop chrome
    html += '<section class="bx-panel">';
    if (canPrompt) {
      html += '<h3>التطبيق جاهز يتثبّت</h3><p>دوس الزرار وهيفتح مربع التثبيت بتاع المتصفح. اختار «تثبيت» وخلاص.</p>' +
        '<p><button class="bx-btn" type="button" id="installBtn2">' + ico('down') + ' ثبّت دلوقتي</button></p>';
    } else if (p === 'android') {
      html += '<h3>التثبيت من قائمة المتصفح</h3><p>المتصفح لسه ما عرضش مربع التثبيت. من كروم: دوس على النقط الثلاثة فوق، وبعدين «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</p>';
    } else {
      html += '<h3>التثبيت من المتصفح</h3><p>على الكمبيوتر: دوس على أيقونة التثبيت في شريط العنوان، أو من القائمة اختار «تثبيت بصمة خير».</p>';
    }
    html += '<p class="bx-note" id="installMsg" hidden></p>';
    html += '</section>';

    html += '<section class="bx-panel"><h3>على الأندرويد</h3><ol class="bx-steps">' +
      '<li>افتح الموقع في كروم.</li><li>دوس على النقط الثلاثة فوق.</li><li>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li></ol></section>';
    html += '<section class="bx-panel"><h3>على الآيفون</h3><ol class="bx-steps">' +
      '<li>افتح الموقع في سفاري (مش كروم).</li><li>دوس على زرار المشاركة.</li><li>اختار «إضافة إلى الشاشة الرئيسية».</li></ol></section>';
    app.innerHTML = html;

    var b = document.getElementById('installBtn2');
    if (b) b.addEventListener('click', function () { doInstall(true); });
  }

  function doInstall(fromPage) {
    if (INSTALL.prompt) {
      var pr = INSTALL.prompt;
      INSTALL.prompt = null;
      pr.prompt();
      pr.userChoice.then(function (res) {
        var msg = document.getElementById('installMsg');
        if (res && res.outcome === 'accepted') {
          INSTALL.installed = true;
          if (msg) { msg.hidden = false; msg.textContent = 'تم التثبيت. هتلاقي الأيقونة على شاشة جهازك.'; }
          setTimeout(function () { if (location.hash.indexOf('install') !== -1) installView(); }, 1200);
        } else {
          if (msg) { msg.hidden = false; msg.textContent = 'المتصفح سألك وانت اخترت الإلغاء. تقدر تجرّب تاني، أو من قائمة المتصفح: «تثبيت التطبيق».'; }
        }
      }).catch(function () {});
      return;
    }
    if (!fromPage) location.hash = '#/install';
  }

  var INSTALL = { prompt: null, installed: false };
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    INSTALL.prompt = e;
    var hb = document.getElementById('installBtn');
    if (hb) hb.classList.add('is-ready');
    if (location.hash.indexOf('install') !== -1) installView();
  });
  window.addEventListener('appinstalled', function () {
    INSTALL.installed = true;
    INSTALL.prompt = null;
    if (location.hash.indexOf('install') !== -1) installView();
  });

  /* ---------- router ---------- */
  function route() {
    var hash = (location.hash || '#/').replace(/^#/, '');
    var parts = hash.split('/').filter(Boolean);
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    nextInfo = null;
    if (!parts.length) return home();
    switch (parts[0]) {
      case 'quran': return parts[1] ? surahView(parseInt(parts[1], 10), parts[2] ? parseInt(parts[2], 10) : 0) : quranList();
      case 'saved': return savedView();
      case 'library': return libraryView();
      case 'tajweed': return parts[1] === 'r' ? tajweedRule(parts[2])
        : (parts[1] === 'm' ? matnLesson(parts[2]) : tajweedView());
      case 'explore': return exploreView();
      case 'games': return parts[1] === 'play' ? gamePlay(parts[2]) : gamesView();
      case 'hadith': return parts[1] === 'c' ? hadithList(parts[2]) : (parts[1] === 'h' ? hadithOne(parts[2]) : hadithHome());
      case 'radio': return radioView();
      case 'adhkar': return parts[1] ? adhkarCategory(parts[1]) : adhkarList();
      case 'duas': return duasView(parts[1] !== undefined ? parseInt(parts[1], 10) : undefined);
      case 'times': return timesView();
      case 'tasbih': return tasbihView();
      case 'reciters': return reciterListView(lastRecBack || '#/quran');
      case 'khatma': return khatmaView();
      case 'ramadan': return ramadanView();
      case 'sources': return sourcesView();
      case 'theme': return themeView();
      case 'install': return installView();
      default: return notFound();
    }
  }

  document.addEventListener('click', function (e) {
    var back = e.target.closest('[data-back]');
    if (back) { if (history.length > 1) history.back(); else location.hash = '#/'; return; }
    var pick = e.target.closest('[data-theme-pick]');
    if (pick) { applyTheme(pick.getAttribute('data-theme-pick')); themeView(); }
  });
  window.addEventListener('hashchange', function () {
    [].forEach.call(document.querySelectorAll('audio'), function (a) { try { a.pause(); } catch (e) {} });
    route();
    window.scrollTo(0, 0);
  });

  var tc = document.getElementById('themeCycle');
  if (tc) tc.addEventListener('click', function () {
    var cur = currentTheme();
    var idx = 0;
    THEMES.forEach(function (t, i) { if (t.id === cur) idx = i; });
    var nxt = THEMES[(idx + 1) % THEMES.length].id;
    applyTheme(nxt);
    if (location.hash.indexOf('theme') !== -1) themeView();
  });

  var ib = document.getElementById('installBtn');
  if (ib) {
    ib.hidden = false;
    ib.addEventListener('click', function () { doInstall(false); });
  }

  var qTheme = new URLSearchParams(location.search).get('theme');
  applyTheme(qTheme && THEMES.some(function (t) { return t.id === qTheme; }) ? qTheme : currentTheme());
  route();
  rmStartClock();
  netBar();
  window.addEventListener('online', netBar);
  window.addEventListener('offline', netBar);
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
  }
})();
