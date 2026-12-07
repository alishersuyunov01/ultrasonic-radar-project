(() => {
  const $ = id => document.getElementById(id);
  const cv = $('radar'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, ox = W / 2, oy = H - 24, R = H - 50, MAXD = 200;
  const S = { pos: 0, dir: 1, locked: false, dist: 0, trail: [], beamTol: 8 };
  const inp = ['tA', 'tD', 'thr', 'stp', 'dly', 'frq'].reduce((o, k) => (o[k] = $(k), o), {});
  const fmt = { tA: ['vA', '°'], tD: ['vD', ' cm'], thr: ['vT', ' cm'], stp: ['vS', '°'], dly: ['vP', ' ms'], frq: ['vF', ' Hz'] };
  const val = k => +inp[k].value;
  Object.keys(inp).forEach(k => inp[k].addEventListener('input', () => { $(fmt[k][0]).textContent = inp[k].value + fmt[k][1]; }));

  let audio;
  function beep(freq, ms) {
    if (!$('snd').checked) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; g.gain.value = 0.05; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + ms / 1000);
    } catch (e) { /* audio unavailable */ }
  }

  // Simulated getDistance(): returns 0 when nothing is in the beam
  const measure = () => Math.abs(S.pos - val('tA')) <= S.beamTol ? val('tD') : 0;

  function ui(locked, d) {
    $('l1').textContent = locked ? 'TARGET ACQUIRED!' : 'SCANNING...';
    $('l2').innerHTML = locked ? 'DIST: ' + d + ' cm' : '&nbsp;';
    $('ledG').classList.toggle('on', !locked);
    $('ledR').classList.toggle('on', locked);
    $('angle').textContent = S.pos + '°';
  }

  // One iteration of loop() + checkRadar()
  function tick() {
    if (!S.locked) {
      S.pos += S.dir * val('stp');
      if (S.pos >= 180) { S.pos = 180; S.dir = -1; }
      if (S.pos <= 0) { S.pos = 0; S.dir = 1; }
    }
    const d = measure();
    if (d > 0 && d <= val('thr')) {
      if (!S.locked) beep(val('frq'), 1000);
      S.locked = true; S.dist = d; ui(true, d);
    } else { S.locked = false; S.dist = 0; ui(false); }
    S.trail.push({ a: S.pos, t: performance.now() });
    setTimeout(tick, val('dly'));
  }

  const pt = (a, r) => { const rad = a * Math.PI / 180; return [ox + Math.cos(rad) * r, oy - Math.sin(rad) * r]; };
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(45,224,138,.25)'; ctx.fillStyle = 'rgba(45,224,138,.6)'; ctx.font = '12px monospace'; ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath(); ctx.arc(ox, oy, R * i / 4, Math.PI, 0); ctx.stroke();
      ctx.fillText(MAXD * i / 4 + ' cm', ox + R * i / 4 - 36, oy + 14);
    }
    for (let a = 0; a <= 180; a += 30) { const [x, y] = pt(a, R); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x, y); ctx.stroke(); }
    // threshold arc
    ctx.strokeStyle = 'rgba(255,77,94,.7)'; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(ox, oy, R * Math.min(val('thr'), MAXD) / MAXD, Math.PI, 0); ctx.stroke(); ctx.setLineDash([]);
    // trail
    const now = performance.now(); S.trail = S.trail.filter(p => now - p.t < 700);
    S.trail.forEach(p => {
      const [x, y] = pt(p.a, R); ctx.strokeStyle = `rgba(45,224,138,${0.35 * (1 - (now - p.t) / 700)})`;
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x, y); ctx.stroke();
    });
    // current beam
    const [bx, by] = pt(S.pos, R); ctx.strokeStyle = S.locked ? '#ff4d5e' : '#2de08a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
    // target
    const [tx, ty] = pt(val('tA'), R * Math.min(val('tD'), MAXD) / MAXD);
    ctx.fillStyle = S.locked ? '#ff4d5e' : '#e6eef5'; ctx.beginPath(); ctx.arc(tx, ty, 8, 0, 7); ctx.fill();
    if (S.locked) { ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx, ty, 14 + (now / 60) % 8, 0, 7); ctx.stroke(); }
    requestAnimationFrame(draw);
  }
  tick(); draw();
})();
