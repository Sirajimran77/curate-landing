/* =====================================================================
   CURATE — Pre-launch page logic
   Vanilla JS, no dependencies. Self-contained for handoff.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------- Waitlist counter (persisted) ---------------- */
  var BASE_WAITLIST = 2413;        // headline number shown across the page
  var FOUNDING_CAP = 3000;
  var store = {
    get joined() { try { return localStorage.getItem('curate_joined') === '1'; } catch (e) { return false; } },
    get spot() { try { return parseInt(localStorage.getItem('curate_spot') || '0', 10); } catch (e) { return 0; } },
    join: function () {
      var spot = BASE_WAITLIST + 1;
      try {
        localStorage.setItem('curate_joined', '1');
        localStorage.setItem('curate_spot', String(spot));
      } catch (e) {}
      return spot;
    }
  };

  function fmt(n) { return n.toLocaleString('en-GB'); }

  function paintCounters() {
    var taken = BASE_WAITLIST + (store.joined ? 1 : 0);
    var takenEl = document.getElementById('spotsTaken');
    var heroEl = document.getElementById('heroCount');
    if (takenEl) takenEl.textContent = fmt(taken);
    if (heroEl) heroEl.textContent = fmt(taken) + '+ already on the list';
    // animate the founding bar to its fill
    var bar = document.getElementById('spotsBar');
    if (bar) {
      setTimeout(function () {
        bar.style.width = Math.min(100, (taken / FOUNDING_CAP) * 100) + '%';
      }, 60);
    }
  }

  /* ---------------- Lead capture (Supabase) ---------------- */
  var SUPABASE_URL = 'https://ddykdhpnpxmzaykjfhvg.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_3zy3fTcJ3R2Gcywdr5EYjw_T86qFyV6';
  var db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  function getLeads() {
    try { return JSON.parse(localStorage.getItem('curate_leads') || '[]'); } catch (e) { return []; }
  }
  function saveLead(email, source) {
    email = (email || '').trim().toLowerCase();
    var leads = getLeads();
    if (!leads.some(function (l) { return l.email === email; })) {
      leads.push({ email: email, ts: new Date().toISOString() });
      try { localStorage.setItem('curate_leads', JSON.stringify(leads)); } catch (e) {}
    }
    db.from('waitlist').insert({ email: email }).then(function () {}).catch(function () {});
    return leads.length;
  }

  // Console helpers to retrieve captured emails during the demo:
  //   curateLeads()          → array of { email, source, ts }
  //   curateDownloadLeads()  → downloads curate-leads.csv
  window.curateLeads = getLeads;
  window.curateDownloadLeads = function () {
    var leads = getLeads();
    var csv = 'email,source,timestamp\n' + leads.map(function (l) {
      return '"' + l.email + '","' + l.source + '","' + l.ts + '"';
    }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'curate-leads.csv';
    a.click();
  };
  try { console.info('%cCurate', 'color:#8A1F2E;font-weight:700', '— ' + getLeads().length + ' lead(s) captured. Run curateLeads() or curateDownloadLeads().'); } catch (e) {}

  /* ---------------- Top bar scroll state ---------------- */
  var topbar = document.getElementById('topbar');
  function onScroll() {
    if (topbar) topbar.classList.toggle('scrolled', window.scrollY > window.innerHeight * 0.7);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- The questionnaire ---------------- */
  var QUESTIONS = [
    {
      id: 'goal',
      title: 'When you need an outfit, what trips you up most?',
      opts: [
        { v: 'decide', label: 'Deciding what to actually wear' },
        { v: 'time', label: 'Finding the time to shop' },
        { v: 'suits', label: 'Knowing what suits me' },
        { v: 'mix', label: 'Making pieces work together' }
      ]
    },
    {
      id: 'shop',
      title: 'How do you shop right now?',
      opts: [
        { v: 'scroll', label: 'Endless scrolling, usually late' },
        { v: 'friends', label: 'I ask friends for a verdict' },
        { v: 'same', label: 'Same few shops, on repeat' },
        { v: 'avoid', label: 'Honestly? I avoid it' }
      ]
    },
    {
      id: 'value',
      title: 'What matters most in what you buy?',
      opts: [
        { v: 'price', label: 'Getting good value' },
        { v: 'last', label: 'Pieces that actually last' },
        { v: 'trend', label: 'Looking current' },
        { v: 'all', label: 'A bit of everything' }
      ]
    },
    {
      id: 'win',
      title: 'A real win for you would be…',
      opts: [
        { v: 'planned', label: 'Outfits planned for the week' },
        { v: 'capsule', label: 'A capsule that just works' },
        { v: 'fit', label: 'Clothes that fit body & budget' },
        { v: 'fast', label: 'Shopping done in minutes' }
      ]
    }
  ];

  // Per-answer line used to build the personalised result
  var LINES = {
    decide: 'Hand Curate the occasion and it decides for you — a complete look you\u2019d actually wear, in seconds.',
    time: 'Curate does the shopping in the background, so a full outfit lands in the time it takes to read this.',
    suits: 'It learns your body, colours and fit, then only ever suggests what genuinely flatters you.',
    mix: 'Every piece it pulls is chosen to work with the rest — no more orphan buys hiding in your wardrobe.',
    scroll: 'No more midnight scrolling — one prompt replaces fifty open tabs.',
    friends: 'It\u2019s the second opinion that\u2019s always on, and always knows your taste.',
    same: 'It widens your world gently, surfacing brands you\u2019d love but never think to check.',
    avoid: 'For people who dread shopping, Curate makes it something you barely have to do.',
    price: 'Set your budget and it styles within it, flagging sales and price drops automatically.',
    last: 'It leans toward considered, lasting pieces over throwaway buys.',
    trend: 'It keeps you current, reading the trends so you don\u2019t have to.',
    all: 'It balances value, longevity and what\u2019s current — the way a great stylist would.',
    planned: 'Ask for the week ahead and it plans every outfit, ready before you are.',
    capsule: 'Ask for a capsule and every item mixes with every other — buy once, wear endlessly.',
    fit: 'It locks to your size and budget, so everything it shows is right for you and shoppable now.',
    fast: 'From brief to checkout links in under a minute — styling at the speed of a text.'
  };

  var answers = {};
  var current = 0;
  var body = document.getElementById('quizBody');
  var resultEl = document.getElementById('quizResult');
  var stepEls = [];

  // Build the dots
  var dotsWrap = document.getElementById('quizDots');
  QUESTIONS.forEach(function (_, i) {
    var d = document.createElement('span');
    d.className = 'd' + (i === 0 ? ' active' : '');
    dotsWrap.appendChild(d);
  });

  // Build the step elements (insert before the result block)
  QUESTIONS.forEach(function (q, i) {
    var step = document.createElement('div');
    step.className = 'q-step' + (i === 0 ? ' active' : '');
    step.setAttribute('data-step', i);

    var optsHtml = q.opts.map(function (o) {
      return '<button type="button" class="q-opt" data-q="' + q.id + '" data-v="' + o.v + '">' +
        '<span class="mk"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>' +
        '<span>' + o.label + '</span></button>';
    }).join('');

    step.innerHTML =
      '<div class="q-num">Question ' + (i + 1) + '</div>' +
      '<div class="q-title">' + q.title + '</div>' +
      '<div class="q-opts">' + optsHtml + '</div>';

    body.insertBefore(step, resultEl);
    stepEls.push(step);
  });

  var dots = dotsWrap.querySelectorAll('.d');
  var progress = document.getElementById('quizProgress');
  var stepLabel = document.getElementById('quizStepLabel');

  function setProgress() {
    var answered = Object.keys(answers).length;
    progress.style.width = (answered / QUESTIONS.length) * 100 + '%';
  }

  function goToStep(i) {
    stepEls.forEach(function (s, idx) { s.classList.toggle('active', idx === i); });
    dots.forEach(function (d, idx) {
      d.classList.toggle('active', idx === i);
      d.classList.toggle('done', idx < i);
    });
    stepLabel.textContent = 'Question ' + (i + 1) + ' of ' + QUESTIONS.length;
    current = i;
  }

  function showResult() {
    stepEls.forEach(function (s) { s.classList.remove('active'); });
    dots.forEach(function (d) { d.classList.add('done'); d.classList.remove('active'); });
    stepLabel.textContent = 'Your snapshot';
    progress.style.width = '100%';

    // Build personalised copy from up to three of the answers
    var order = ['goal', 'win', 'shop', 'value'];
    var picks = order.filter(function (k) { return answers[k]; }).slice(0, 3);
    var lead = 'Based on what you told us, here\u2019s how Curate would change your week:';

    var listHtml = picks.map(function (k) {
      return '<li><span class="ic">✓</span><span>' + LINES[answers[k]] + '</span></li>';
    }).join('');

    document.getElementById('resultLead').textContent = lead;
    document.getElementById('resultList').innerHTML = listHtml;

    // tailor the headline a touch
    var titleMap = {
      avoid: 'You\u2019d rather not think about clothes. Perfect.',
      time: 'You\u2019re short on time. Curate gives it back.',
      decide: 'Decision fatigue, meet your off switch.'
    };
    var t = titleMap[answers.shop] || titleMap[answers.goal] || 'Curate was built for someone exactly like you.';
    document.getElementById('resultTitle').textContent = t;

    resultEl.classList.add('active');
    // nudge the card into view if the result grew past the fold
    setTimeout(function () {
      var card = document.getElementById('quizCard');
      var r = card.getBoundingClientRect();
      if (r.top < 10) window.scrollTo({ top: window.scrollY + r.top - 90, behavior: 'smooth' });
    }, 80);
  }

  // Option click handling (single-select, auto-advance)
  body.addEventListener('click', function (e) {
    var btn = e.target.closest('.q-opt');
    if (!btn) return;
    var q = btn.getAttribute('data-q');
    var v = btn.getAttribute('data-v');
    answers[q] = v;

    // visually select within this step
    var step = btn.closest('.q-step');
    step.querySelectorAll('.q-opt').forEach(function (o) { o.classList.remove('sel'); });
    btn.classList.add('sel');
    setProgress();

    var idx = parseInt(step.getAttribute('data-step'), 10);
    setTimeout(function () {
      if (idx < QUESTIONS.length - 1) goToStep(idx + 1);
      else showResult();
    }, 280);
  });

  /* ---------------- Email capture ---------------- */
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }

  function wireCapture(formId, inputId, source, onDone) {
    var form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById(inputId);
      var email = input.value.trim();
      if (!validEmail(email)) {
        input.classList.remove('field-err'); void input.offsetWidth;
        input.classList.add('field-err');
        input.focus();
        return;
      }
      saveLead(email, source);
      var spot = store.joined ? store.spot : store.join();
      paintCounters();
      onDone(spot, email);
    });
    document.getElementById(inputId).addEventListener('input', function () {
      this.classList.remove('field-err');
    });
  }

  /* ---------------- Hero standalone email box ---------------- */
  function paintHeroJoined(spot) {
    var taken = BASE_WAITLIST + 1;
    var st = document.getElementById('heroSpotsTaken');
    if (st) st.textContent = fmt(taken);
    var hs = document.getElementById('heroSpot');
    if (hs) hs.textContent = '#' + fmt(spot);
    var bar = document.getElementById('heroSpotsBar');
    if (bar) setTimeout(function () { bar.style.width = Math.min(100, (taken / FOUNDING_CAP) * 100) + '%'; }, 60);
  }
  function showHeroJoined() {
    var form = document.getElementById('heroForm');
    var link = document.getElementById('heroQuizLink');
    var box = document.getElementById('heroJoined');
    if (form) form.style.display = 'none';
    if (link) link.style.display = 'none';
    if (box) box.classList.add('show');
  }
  function syncHeroToJoined() {
    if (!store.joined) return;
    paintHeroJoined(store.spot);
    showHeroJoined();
  }
  // "Not you?" — return the hero (and founding) to their entry-form state
  function resetJoinedView() {
    try { localStorage.setItem('curate_joined', '0'); localStorage.setItem('curate_spot', '0'); } catch (e) {}
    var form = document.getElementById('heroForm');
    var link = document.getElementById('heroQuizLink');
    var box = document.getElementById('heroJoined');
    if (form) form.style.display = '';
    if (link) link.style.display = '';
    if (box) box.classList.remove('show');
    var ff = document.getElementById('foundingForm');
    var fs = document.getElementById('foundingSuccess');
    if (ff) ff.style.display = '';
    if (fs) fs.classList.remove('show');
    var he = document.getElementById('heroEmail');
    if (he) { he.value = ''; he.focus(); }
  }
  var heroResetBtn = document.getElementById('heroReset');
  if (heroResetBtn) heroResetBtn.addEventListener('click', resetJoinedView);

  // Hero capture (the standalone box) — fills in, then reveals the 2,414 / 3,000 box
  wireCapture('heroForm', 'heroEmail', 'hero', function (spot) {
    paintHeroJoined(spot);
    showHeroJoined();
    syncFoundingToJoined();
  });

  // Quiz result capture
  wireCapture('resultForm', 'resultEmail', 'quiz', function (spot) {
    document.getElementById('resultCapture').style.display = 'none';
    var s = document.getElementById('resultSuccess');
    document.getElementById('resultSpot').textContent = '#' + fmt(spot);
    s.classList.add('show');
    syncFoundingToJoined();
    syncHeroToJoined();
  });

  // Founding capture
  wireCapture('foundingForm', 'foundingEmail', 'founding', function (spot) {
    document.getElementById('foundingForm').style.display = 'none';
    var s = document.getElementById('foundingSuccess');
    var spotEl = document.getElementById('foundingSpot');
    if (spotEl) spotEl.textContent = '#' + fmt(spot);
    s.classList.add('show');
    syncHeroToJoined();
  });

  // "Join the waitlist" buttons funnel to the hero email box
  window.curateJoin = function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    var input = document.getElementById('heroEmail');
    if (input && input.offsetParent !== null) setTimeout(function () { input.focus(); }, 420);
  };

  // If the user already joined (this session or a prior visit), reflect it
  function syncFoundingToJoined() {
    if (!store.joined) return;
    var ff = document.getElementById('foundingForm');
    var fs = document.getElementById('foundingSuccess');
    if (ff && fs && !fs.classList.contains('show')) {
      var spotEl = document.getElementById('foundingSpot');
      if (spotEl) spotEl.textContent = '#' + fmt(store.spot);
      ff.style.display = 'none';
      fs.classList.add('show');
    }
  }

  /* ---------------- FAQ accordion ---------------- */
  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.closest('.faq-item');
      var a = item.querySelector('.faq-a');
      var open = item.classList.toggle('open');
      a.style.maxHeight = open ? a.scrollHeight + 'px' : '0';
    });
  });

  /* ---------------- Reveal on scroll ---------------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  /* ---------------- Init ---------------- */
  paintCounters();
  syncFoundingToJoined();
  syncHeroToJoined();
})();
