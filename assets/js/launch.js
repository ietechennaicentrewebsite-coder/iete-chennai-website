/* IETE Chennai Centre - website inauguration curtain.

   HOW IT WORKS
   - While the website is not yet inaugurated, every visitor sees a closed curtain.
     It opens by itself, live, the moment the website is inaugurated.
   - Ceremony screen:   https://ietechennai.org/?inaugurate=CEREMONY-KEY
     shows the "Inaugurate" button. One click opens the site for everyone.
   - Rehearsal:         https://ietechennai.org/?rehearse
     plays the whole ceremony on that screen only - nothing is saved.
   - Undo a test:       https://ietechennai.org/?inaugurate=CEREMONY-KEY&reset
   - After the event, set enabled to false below and push: the curtain code
     then never runs again. */
(function () {
  'use strict';

  var CONFIG = {
    enabled: true,
    endpoint: 'launch/launch.php',
    // Shown on the plaque after the ribbon is cut. Put the President's name here,
    // e.g. 'Dr. A. B. Name, President, IETE'.
    inauguratedBy: 'the President, IETE',
    pollMs: 5000
  };
  if (!CONFIG.enabled || !window.fetch || !document.documentElement.classList) return;

  var html = document.documentElement;
  var qs = new URLSearchParams(location.search);
  var key = qs.get('inaugurate');
  var rehearse = qs.has('rehearse');
  var reset = qs.has('reset');
  var ceremony = !!key || rehearse;
  var LS = 'iete-website-inaugurated';

  function remembered() { try { return localStorage.getItem(LS) === '1'; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(LS, '1'); } catch (e) {} }
  function forget() { try { localStorage.removeItem(LS); } catch (e) {} }

  if (!ceremony && remembered()) return;   // this visitor has already seen it open

  // keep the key off the projector's address bar
  if (key || rehearse || reset) {
    qs.delete('inaugurate'); qs.delete('rehearse'); qs.delete('reset');
    var rest = qs.toString();
    try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch (e) {}
  }

  html.classList.add('launch-pending');     // hides the page until we know

  function status() {
    return fetch(CONFIG.endpoint + '?t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function post(action) {
    var body = new URLSearchParams();
    body.set('action', action); body.set('key', key || '');
    return fetch(CONFIG.endpoint, { method: 'POST', body: body, cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); });
  }
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function unlockQuietly() {
    html.classList.remove('launch-pending', 'launch-locked');
  }

  /* ------------------------------------------------------------ the curtain */
  var el = {};
  function build(mode) {
    var root = document.createElement('div');
    root.className = 'launch';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'launch-title');
    var action = mode === 'ceremony'
      ? '<button type="button" class="launch-seal"><span>Inaugurate</span></button>'
      : '<span class="launch-seal launch-seal--wait" aria-hidden="true"><span>Opening<br>soon</span></span>';
    var hint = mode === 'ceremony'
      ? 'Click the seal to inaugurate the website'
      : '<i class="launch-pulse"></i>The website is being inaugurated &mdash; this page will open by itself';
    root.innerHTML =
      '<div class="launch-curtain launch-curtain--l"></div>' +
      '<div class="launch-curtain launch-curtain--r"></div>' +
      '<div class="launch-pelmet"></div>' +
      '<div class="launch-stage">' +
        '<div class="launch-emblem"><img src="assets/img/logo.png" alt="IETE emblem"></div>' +
        '<p class="launch-inst">The Institution of Electronics and Telecommunication Engineers</p>' +
        '<h1 id="launch-title" class="launch-centre">Chennai Centre</h1>' +
        '<p class="launch-est">Established 1955 &nbsp;&middot;&nbsp; 72 Years of Excellence</p>' +
        '<p class="launch-kicker">Inauguration of the Official Website</p>' +
        '<p class="launch-url">www.ietechennai.org</p>' +
      '</div>' +
      '<div class="launch-ribbon"><span class="launch-ribbon-l"></span><span class="launch-ribbon-r"></span>' + action + '</div>' +
      '<p class="launch-hint">' + hint + '</p>' +
      (rehearse ? '<p class="launch-tag">Rehearsal &middot; nothing is saved</p>' : '');
    document.body.appendChild(root);
    el.root = root;
    el.btn = root.querySelector('button.launch-seal');
    html.classList.remove('launch-pending');
    html.classList.add('launch-locked');
    if (el.btn) {
      el.btn.addEventListener('click', inaugurate);
      setTimeout(function () { el.btn.focus({ preventScroll: true }); }, 60);
      // presentation clickers send PageDown / ArrowRight
      document.addEventListener('keydown', function onKey(e) {
        if (['PageDown', 'ArrowRight', 'Enter', ' '].indexOf(e.key) > -1 && el.btn && !el.done) {
          e.preventDefault(); inaugurate();
        }
      });
    }
  }

  function open(withChime) {
    if (el.done) return; el.done = true;
    var root = el.root;
    if (withChime) chime();
    root.classList.add('is-cut');                      // ribbon parts, seal flashes
    setTimeout(function () { root.classList.add('is-opening'); confetti(); }, 650);   // curtains draw back
    setTimeout(function () {
      html.classList.remove('launch-locked');
      root.classList.add('is-gone');
    }, 2600);
    setTimeout(function () { root.parentNode && root.parentNode.removeChild(root); plaque(); }, 3300);
  }

  function inaugurate() {
    if (el.done) return;
    open(true);
    if (rehearse) return;
    remember();
    post('inaugurate').then(function (r) { mark(r && r.ok); }, function () { mark(false); });
  }

  /* a small dot, bottom-left, for the organisers: green = the whole site is open */
  function mark(ok) {
    var d = document.createElement('span');
    d.className = 'launch-dot ' + (ok ? 'is-ok' : 'is-bad');
    d.title = ok ? 'Website opened for every visitor' : 'Opened on this screen only - check launch/launch.php';
    document.body.appendChild(d);
    setTimeout(function () { d.parentNode && d.parentNode.removeChild(d); }, 60000);
  }

  function plaque() {
    var d = new Date();
    var date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    var p = document.createElement('div');
    p.className = 'launch-plaque';
    p.setAttribute('role', 'status');
    p.innerHTML = '<img src="assets/img/logo.png" alt="">' +
      '<div><strong>The official website of IETE Chennai Centre</strong>' +
      '<span>inaugurated by ' + CONFIG.inauguratedBy + ' &middot; ' + date + '</span></div>' +
      '<button type="button" aria-label="Close">&times;</button>';
    document.body.appendChild(p);
    requestAnimationFrame(function () { p.classList.add('is-in'); });
    function close() { p.classList.remove('is-in'); setTimeout(function () { p.remove(); }, 500); }
    p.querySelector('button').addEventListener('click', close);
    setTimeout(close, 12000);
  }

  /* ---------------------------------------------------------- sound + confetti */
  function chime() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var ac = new A(), now = ac.currentTime;
      [[523.25, 0], [659.25, .12], [783.99, .24], [1046.5, .36]].forEach(function (n) {
        [1, 2.01, 3.02].forEach(function (h, i) {
          var o = ac.createOscillator(), g = ac.createGain();
          o.type = 'sine'; o.frequency.value = n[0] * h;
          var t = now + n[1], peak = [.16, .05, .02][i];
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(peak, t + .015);
          g.gain.exponentialRampToValueAtTime(.0001, t + 2.4);
          o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 2.5);
        });
      });
    } catch (e) {}
  }

  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'); c.className = 'launch-confetti';
    document.body.appendChild(c);
    var ctx = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr;
    var colours = ['#e3c16f', '#f4dd96', '#c8a95a', '#ffffff', '#9fb9dc', '#ff9933', '#138808'];
    var bits = [], n = Math.min(260, Math.round(innerWidth / 5));
    for (var i = 0; i < n; i++) {
      var side = i % 2 ? 1 : -1;
      bits.push({
        x: W / 2 + side * (Math.random() * W * .08), y: H * .5,
        vx: side * (Math.random() * 14 + 3) * dpr, vy: -(Math.random() * 15 + 6) * dpr,
        w: (Math.random() * 7 + 5) * dpr, h: (Math.random() * 11 + 6) * dpr,
        r: Math.random() * 6.3, vr: (Math.random() - .5) * .3,
        c: colours[(Math.random() * colours.length) | 0]
      });
    }
    var t0 = performance.now();
    (function frame(t) {
      var age = (t - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, Math.min(1, 5 - age));
      bits.forEach(function (b) {
        b.vy += .32 * dpr; b.vx *= .985; b.vy *= .985;
        b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.scale(1, Math.cos(b.r * 2));
        ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      });
      if (age < 5) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  /* ------------------------------------------------------------------- start */
  if (reset && key) {
    forget();
    ready(function () {
      build('ceremony');
      post('reset').then(function (r) {
        var h = el.root.querySelector('.launch-hint');
        h.textContent = r && r.ok ? 'Curtain restored for every visitor. Reload this page to inaugurate again.'
                                  : 'Reset failed - check the ceremony key.';
      });
    });
    return;
  }

  if (ceremony) { ready(function () { build('ceremony'); }); return; }

  // ordinary visitor: ask the server, and fail open if it cannot answer
  var decided = false;
  var giveUp = setTimeout(function () { if (!decided) { decided = true; unlockQuietly(); } }, 4000);
  status().then(function (s) {
    if (decided) return; decided = true; clearTimeout(giveUp);
    if (s && s.launched) { remember(); unlockQuietly(); return; }
    ready(function () {
      build('wait');
      (function poll() {
        setTimeout(function () {
          status().then(function (s2) {
            if (s2 && s2.launched) { remember(); open(false); } else poll();
          }, poll);
        }, CONFIG.pollMs);
      })();
    });
  }, function () {
    if (decided) return; decided = true; clearTimeout(giveUp); unlockQuietly();
  });
})();
