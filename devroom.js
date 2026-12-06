/* 스포일러 주의: 열어보면 재미없어져요 */
(() => {
  'use strict';
  const css = `
  #devroom{position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#07061a;color:#f4f2ff;font-family:"Mona12","Gulim",monospace;overflow:hidden}
  #devroom[open]{display:flex;flex-direction:column;animation:dr-boot .45s steps(8,end)}
  @keyframes dr-boot{0%{clip-path:inset(50% 0 50% 0);filter:brightness(4)}60%{clip-path:inset(0 0 0 0);filter:brightness(1.8)}100%{filter:none}}
  #devroom::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:repeating-linear-gradient(0deg,#0000 0 3px,#0000002e 3px 4px)}
  #devroom button{font:inherit;font-size:13px;color:#f4f2ff;background:#1b1745;border:2px solid #6f63d9;padding:8px 13px;cursor:pointer;box-shadow:3px 3px 0 #000;white-space:nowrap;flex:none}
  #devroom button:hover{background:#2c2570;border-color:#8ffcff}
  #devroom button:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #000}
  #devroom button.on{background:#8ffcff;color:#0a0820;border-color:#fff}
  #devroom button:focus-visible{outline:2px solid #ffe66d;outline-offset:2px}
  .dr-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:2px solid #6f63d9;background:linear-gradient(90deg,#1a1050,#3a1260,#0e2a58,#1a1050);background-size:300% 100%;animation:dr-flow 9s linear infinite}
  @keyframes dr-flow{to{background-position:300% 0}}
  .dr-title{font-size:clamp(17px,4.5vw,25px);font-weight:700;text-shadow:2px 0 #ff4fd8,-2px 0 #4ff5ff;white-space:nowrap}
  .dr-tabs,.dr-tools{display:flex;gap:8px;padding:10px 16px;overflow-x:auto;flex:none}
  .dr-stage{position:relative;flex:1;min-height:0;margin:0 16px 14px;border:2px solid #6f63d9;background:#0b0926;box-shadow:0 0 28px #6f63d988,inset 0 0 40px #000}
  .dr-stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
  .dr-ui{position:absolute;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;padding:16px;text-align:center}
  .dr-ui p{margin:0;line-height:1.7}
  .dr-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
  .dr-cards{display:grid;grid-template-columns:repeat(4,minmax(52px,72px));gap:8px}
  #devroom .dr-cards button{height:72px;padding:0;font-size:28px}
  #devroom .dr-cards button.done{background:#164a3a;border-color:#7dffb0}
  .dr-holes{display:grid;grid-template-columns:repeat(3,minmax(70px,96px));gap:10px}
  #devroom .dr-holes button{height:84px;font-size:36px;touch-action:manipulation}
  #devroom .dr-react{width:min(430px,100%);height:210px;font-size:19px}
  `;

  let dlg, stage, tools, tabs, cleanup = null, current = 'pet';

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (text, fn) => { const b = el('button', '', text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const best = {
    get(k) { try { return Number(localStorage.getItem('dr-best-' + k)) || 0; } catch { return 0; } },
    set(k, v) { try { localStorage.setItem('dr-best-' + k, v); } catch {} }
  };

  /* 캔버스 + 루프 공통 */
  function makeCanvas(step) {
    const c = el('canvas'); stage.append(c);
    const g = c.getContext('2d');
    const size = { w: 0, h: 0 };
    const fit = () => {
      const r = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      size.w = stage.clientWidth || r.width; size.h = stage.clientHeight || r.height;
      c.width = size.w * d; c.height = size.h * d; g.setTransform(d, 0, 0, d, 0, 0);
    };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();
    let id, last = performance.now(), acc = 0;
    const loop = now => {
      acc += Math.min(100, now - last); last = now;
      while (acc >= 16.66) { step(g, size, now, true); acc -= 16.66; }
      step(g, size, now, false);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return { c, size, stop() { cancelAnimationFrame(id); ro.disconnect(); } };
  }
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: rand(1, 3), v: rand(.2, 1) }));
  function sky(g, s, t) {
    const gr = g.createLinearGradient(0, 0, 0, s.h);
    gr.addColorStop(0, '#09061f'); gr.addColorStop(1, '#2a1052');
    g.fillStyle = gr; g.fillRect(0, 0, s.w, s.h);
    for (const p of stars) {
      g.globalAlpha = .35 + .6 * Math.abs(Math.sin(t / 700 * p.v + p.x * 20));
      g.fillStyle = '#fff'; g.fillRect(p.x * s.w, p.y * s.h, p.s, p.s);
    }
    g.globalAlpha = 1;
  }

  /* ───── 미니미 놀이터 ───── */
  function petRoom() {
    let zeroG = false, dance = 0, hat = 0, mood = 'idle', moodUntil = 0, line = '', lineUntil = 0;
    let held = null, pointer = { x: 0, y: 0 }, calm = 0, walkX = null, nextIdle = 0, affection = 0;
    const foods = [], bits = [], pts = {}, sticks = [];
    let ready = false;
    const talk = (t, ms = 2600) => { line = t; lineUntil = performance.now() + ms; };
    const feel = (m, ms) => { mood = m; moodUntil = performance.now() + ms; };
    const burst = (x, y, ch, n = 8) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rand(-2.5, 2.5), vy: rand(-4, -1), life: 60, ch }); };

    function build(w, h) {
      const x = w / 2, f = h - 46;
      const add = (n, dx, dy, r) => pts[n] = { x: x + dx, y: f + dy, px: x + dx, py: f + dy, r };
      add('head', 0, -112, 32); add('chest', 0, -66, 14); add('hip', 0, -38, 12);
      add('lh', -38, -48, 9); add('rh', 38, -48, 9); add('lf', -18, 0, 9); add('rf', 18, 0, 9);
      [['head', 'chest'], ['chest', 'hip'], ['chest', 'lh'], ['chest', 'rh'], ['hip', 'lf'], ['hip', 'rf'], ['head', 'hip']]
        .forEach(([a, b]) => sticks.push([pts[a], pts[b], Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y)]));
      ready = true;
      talk('왔구나! 나 클로드 미니미야. 잡아서 놀아줘!', 4200);
    }

    function physics(s, now) {
      const floor = s.h - 36;
      for (const p of Object.values(pts)) {
        const vx = (p.x - p.px) * .985, vy = (p.y - p.py) * .985;
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + (zeroG ? 0 : .5);
      }
      if (held) {
        held.x += (pointer.x - held.x) * .55; held.y += (pointer.y - held.y) * .55;
        calm = 0;
      } else calm++;

      const hip = pts.hip, grounded = Math.max(pts.lf.y, pts.rf.y) > floor - 22;
      if (!held && !zeroG && calm > 55 && (grounded || hip.y > floor - 70)) {
        const food = foods.find(f => f.y >= floor - 12);
        let cx = hip.x;
        if (food) {
          cx += clamp(food.x - hip.x, -2.2, 2.2);
          if (Math.abs(food.x - hip.x) < 24) {
            foods.splice(foods.indexOf(food), 1); affection += 2; feel('happy', 1600);
            burst(pts.head.x, pts.head.y, '♥'); talk(pick(['냠냠! 맛있다!', '이거 완전 내 취향이야', '한 입 더… 안 돼?']));
          }
        } else if (walkX != null) {
          cx += clamp(walkX - hip.x, -1.1, 1.1);
          if (Math.abs(walkX - hip.x) < 4) walkX = null;
        }
        cx = clamp(cx, 45, s.w - 45);
        const walking = Math.abs(cx - hip.x) > .3, swing = walking ? Math.sin(now / 110) * 14 : 0;
        const d = dance > now ? Math.sin(now / 130) : 0, bob = dance > now ? Math.abs(Math.cos(now / 130)) * 12 : Math.sin(now / 500) * 1.5;
        const pose = {
          head: [d * 18, -112 + bob], chest: [d * 8, -66 + bob], hip: [0, -38 + bob / 2],
          lh: [-38, -48 - (d ? 38 + d * 34 : 0)], rh: [38, -48 - (d ? 38 - d * 34 : 0)],
          lf: [-18 + swing, -(walking ? Math.max(0, swing) / 2 : 0)], rf: [18 - swing, -(walking ? Math.max(0, -swing) / 2 : 0)]
        };
        const k = Math.min(.2, (calm - 55) / 400);
        for (const [n, [dx, dy]] of Object.entries(pose)) {
          const p = pts[n], mx = (cx + dx - p.x) * k, my = (floor + dy - p.y) * k;
          p.x += mx; p.y += my; p.px += mx * .85; p.py += my * .85;
        }
      }

      for (let i = 0; i < 7; i++) {
        for (const [a, b, len] of sticks) {
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, f = (d - len) / d / 2;
          a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
        }
        for (const p of Object.values(pts)) {
          const bottom = floor - (p.r > 20 ? p.r : 3);
          if (p.y > bottom) {
            const impact = p.y - p.py;
            if (impact > 13 && p === pts.head && i === 0) { feel('dizzy', 2200); burst(p.x, p.y, '★'); talk(pick(['으아악 머리…', '별이 보여…', '방금 건 10점 만점에 10점'])); }
            p.y = bottom; p.py = p.y + Math.max(0, impact) * .35; p.px += (p.x - p.px) * .3;
          }
          if (p.y < p.r) { p.y = p.r; p.py = p.y + (p.y - p.py) * .4; }
          if (p.x < p.r || p.x > s.w - p.r) { const v = p.x - p.px; p.x = clamp(p.x, p.r, s.w - p.r); p.px = p.x + v * .6; }
        }
      }

      for (const f of foods) { f.vy += .35; f.y = Math.min(floor - 10, f.y + f.vy); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.x += b.vx; b.y += b.vy; b.vy += .09; if (--b.life < 0) bits.splice(i, 1); }
      if (now > nextIdle) {
        nextIdle = now + rand(4500, 8000);
        if (!held && calm > 90 && !foods.length) {
          walkX = rand(60, Math.max(61, s.w - 60));
          if (now > lineUntil) talk(pick(['심심해~ 던져줘도 돼', '여기 별 진짜 많다', '버그는 내가 안 만들었어… 아마도', '오늘 뭐 하고 놀까?', '춤 버튼 눌러볼래?', '게임 탭에서 기록 세워봐!']));
        }
      }
    }

    function draw(g, s, now) {
      sky(g, s, now);
      const floor = s.h - 36;
      g.fillStyle = '#1d1750'; g.fillRect(0, floor, s.w, 36);
      g.fillStyle = '#8ffcff'; g.fillRect(0, floor, s.w, 3);
      g.strokeStyle = '#6f63d955'; g.lineWidth = 2;
      for (let x = -((now / 40) % 48); x < s.w; x += 48) { g.beginPath(); g.moveTo(x + 16, floor + 3); g.lineTo(x, s.h); g.stroke(); }
      const P = pts;
      const limb = (a, b, w, col) => { g.lineCap = 'round'; g.strokeStyle = '#171235'; g.lineWidth = w + 6; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
      const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#171235'; g.stroke(); };
      limb(P.hip, P.lf, 11, '#5a50b8'); limb(P.hip, P.rf, 11, '#5a50b8');
      dot(P.lf.x, P.lf.y - 3, 8, '#ffe66d'); dot(P.rf.x, P.rf.y - 3, 8, '#ffe66d');
      limb(P.chest, P.lh, 9, '#7ee8d0'); limb(P.chest, P.rh, 9, '#7ee8d0');
      limb(P.chest, P.hip, 25, '#7ee8d0');
      dot(P.lh.x, P.lh.y, 8, '#fff4e4'); dot(P.rh.x, P.rh.y, 8, '#fff4e4');
      /* 얼굴 */
      const h = P.head, ang = Math.atan2(h.y - P.hip.y, h.x - P.hip.x) + Math.PI / 2;
      g.save(); g.translate(h.x, h.y); g.rotate(ang);
      g.strokeStyle = '#171235'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -28); g.quadraticCurveTo(4, -42, 14, -43); g.stroke();
      g.fillStyle = Math.floor(now / 450) % 2 ? '#ffe66d' : '#ff8bd8'; g.fillRect(11, -49, 10, 12);
      dot(0, 0, 32, '#fff4e4');
      g.fillStyle = '#241c52'; g.fillRect(-24, -15, 48, 33);
      g.fillStyle = g.strokeStyle = '#8ffcff'; g.lineWidth = 3;
      const m = held ? 'held' : mood;
      for (const x of [-11, 11]) {
        if (m === 'dizzy') { g.beginPath(); g.moveTo(x - 4, -8); g.lineTo(x + 4, 0); g.moveTo(x + 4, -8); g.lineTo(x - 4, 0); g.stroke(); }
        else if (m === 'happy') { g.beginPath(); g.moveTo(x - 5, -2); g.lineTo(x, -8); g.lineTo(x + 5, -2); g.stroke(); }
        else if (m === 'held') { g.beginPath(); g.arc(x, -4, 5, 0, 7); g.stroke(); }
        else if (now % 3200 < 130) g.fillRect(x - 4, -4, 8, 2);
        else g.fillRect(x - 3, -9, 7, 10);
      }
      if (m === 'held') g.fillRect(-4, 6, 8, 8);
      else if (m === 'happy') { g.beginPath(); g.arc(0, 6, 6, 0, Math.PI); g.fill(); }
      else g.fillRect(-6, 9, 12, 3);
      g.fillStyle = '#ff8bd8aa'; g.fillRect(-23, 5, 7, 4); g.fillRect(16, 5, 7, 4);
      if (hat === 1) { g.fillStyle = '#ffd54a'; g.beginPath(); g.moveTo(-20, -28); g.lineTo(-22, -52); g.lineTo(-9, -40); g.lineTo(0, -57); g.lineTo(9, -40); g.lineTo(22, -52); g.lineTo(20, -28); g.closePath(); g.fill(); g.strokeStyle = '#171235'; g.stroke(); }
      if (hat === 2) { g.fillStyle = '#ff5f8f'; g.beginPath(); g.moveTo(-20, -26); g.lineTo(-3, -66); g.lineTo(18, -26); g.closePath(); g.fill(); dot(-3, -66, 6, '#fff'); }
      if (hat === 3) { g.fillStyle = '#0a0a12'; g.fillRect(-26, -13, 22, 13); g.fillRect(4, -13, 22, 13); g.fillRect(-5, -10, 10, 3); g.fillStyle = '#fff'; g.fillRect(-23, -11, 5, 3); g.fillRect(7, -11, 5, 3); }
      g.restore();

      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '28px sans-serif'; g.fillStyle = '#fff';
      for (const f of foods) g.fillText(f.ch, f.x, f.y);
      g.font = '18px sans-serif';
      for (const b of bits) { g.globalAlpha = clamp(b.life / 40, 0, 1); g.fillStyle = b.ch === '♥' ? '#ff6fb5' : '#ffe66d'; g.fillText(b.ch, b.x, b.y); }
      g.globalAlpha = 1;
      if (now < lineUntil) {
        g.font = '13px Mona12, Gulim, monospace';
        const w = Math.min(s.w - 16, g.measureText(line).width + 24), x = clamp(h.x, w / 2 + 8, s.w - w / 2 - 8), y = Math.max(46, h.y - 88);
        g.fillStyle = '#fff'; g.fillRect(x - w / 2, y - 17, w, 34); g.strokeStyle = '#171235'; g.lineWidth = 3; g.strokeRect(x - w / 2, y - 17, w, 34);
        g.fillStyle = '#171235'; g.fillText(line, x, y + 1, w - 14);
      }
      g.textAlign = 'left'; g.font = '13px Mona12, Gulim, monospace'; g.fillStyle = '#ff9ed2'; g.fillText('♥ 친밀도 ' + affection, 12, 18);
    }

    const view = makeCanvas((g, s, now, tick) => {
      if (!s.w || !s.h) return;
      if (!ready) build(s.w, s.h);
      if (mood !== 'idle' && now > moodUntil) mood = 'idle';
      if (tick) physics(s, now); else draw(g, s, now);
    });
    const at = e => { const r = view.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    view.c.addEventListener('pointerdown', e => {
      pointer = at(e);
      let found = null, dist = 55;
      for (const p of Object.values(pts)) { const d = Math.hypot(p.x - pointer.x, p.y - pointer.y) - (p.r > 20 ? 18 : 0); if (d < dist) { dist = d; found = p; } }
      if (found) {
        held = found; view.c.setPointerCapture(e.pointerId); view.c.style.cursor = 'grabbing';
        talk(found === pts.head ? '머, 머리채는 안 돼!' : pick(['우와아 난다!', '내려줘~ 아니 더 해줘!', '어디 데려가는 거야?']), 1800);
      } else walkX = pointer.x;
    });
    view.c.addEventListener('pointermove', e => { pointer = at(e); });
    const drop = () => { held = null; view.c.style.cursor = 'grab'; };
    view.c.addEventListener('pointerup', drop); view.c.addEventListener('pointercancel', drop);
    view.c.style.cursor = 'grab';

    const kick = (vx, vy) => { for (const p of Object.values(pts)) { p.px = p.x - vx; p.py = p.y - vy; } calm = 0; };
    const gravity = btn('🪐 무중력', () => { zeroG = !zeroG; gravity.classList.toggle('on', zeroG); if (zeroG) { kick(rand(-2, 2), -3); talk('둥실둥실~ 우주다!'); } else talk('착지 준비!'); });
    tools.append(
      btn('🤚 쓰다듬기', () => { affection++; feel('happy', 1500); burst(pts.head.x, pts.head.y - 20, '♥'); talk(pick(['헤헤 좋아', '쓰담쓰담 충전 중…', '너 손길 인정'])); }),
      btn('🍪 간식', () => { if (foods.length < 8) foods.push({ x: rand(40, Math.max(41, view.size.w - 40)), y: 20, vy: 0, ch: pick(['🍪', '🍓', '🍕', '🍩', '🍙']) }); }),
      btn('🎵 춤', () => { dance = performance.now() + 6000; calm = 100; feel('happy', 6000); burst(pts.head.x, pts.head.y, '♪', 12); talk('내 스텝 잘 봐!'); }),
      btn('🚀 날리기', () => { kick(rand(-14, 14), -17); talk('으아아아아!'); }),
      gravity,
      btn('🎩 꾸미기', () => { hat = (hat + 1) % 4; talk(['원래대로!', '왕관이다. 에헴.', '파티 시작!', '나 좀 멋있지?'][hat]); }),
      btn('✊✌️✋ 가위바위보', () => {
        const me = pick([0, 1, 2]), you = pick([0, 1, 2]), n = ['바위', '가위', '보'];
        talk(`너(자동) ${n[you]} · 나 ${n[me]} → ${me === you ? '비겼네!' : (you - me + 3) % 3 === 2 ? '네가 이겼어!' : '내가 이겼다~'}`, 3500);
      })
    );
    return () => view.stop();
  }

  /* ───── 별똥별 피하기 ───── */
  function dodge() {
    let me = .5, rocks = [], score = 0, state = 'ready', t = 0, keys = {};
    const start = () => { if (state === 'run') return; state = 'run'; rocks = []; score = 0; t = 0; };
    const view = makeCanvas((g, s, now, tick) => {
      const y = s.h - 38, x = me * s.w;
      if (tick) {
        if (state !== 'run') return;
        me = clamp(me + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 7 / s.w, .03, .97);
        if (++t % Math.max(8, 30 - Math.floor(t / 200)) === 0) rocks.push({ x: rand(0, s.w), y: -20, r: rand(8, 19), v: rand(2.4, 4.4) + t / 900 });
        for (const r of rocks) { r.y += r.v; if (Math.hypot(r.x - x, r.y - y) < r.r + 11) { state = 'over'; if (score > best.get('dodge')) best.set('dodge', score); } }
        rocks = rocks.filter(r => r.y < s.h + 30); score = Math.floor(t / 6);
        return;
      }
      sky(g, s, now);
      for (const r of rocks) { g.fillStyle = '#ff9d4f'; g.globalAlpha = .35; g.fillRect(r.x - r.r / 2, r.y - r.r * 3, r.r, r.r * 3); g.globalAlpha = 1; g.fillStyle = '#ffd36b'; g.fillRect(r.x - r.r * .8, r.y - r.r * .8, r.r * 1.6, r.r * 1.6); }
      g.fillStyle = '#8ffcff'; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 15, y + 13); g.lineTo(x, y + 6); g.lineTo(x - 15, y + 13); g.fill();
      g.fillStyle = '#fff'; g.font = '14px Mona12, Gulim, monospace'; g.textAlign = 'left'; g.fillText(`점수 ${score}   최고 ${best.get('dodge')}`, 12, 22);
      if (state !== 'run') { g.textAlign = 'center'; g.font = '20px Mona12, Gulim, monospace'; g.fillText(state === 'over' ? `쾅! ${score}점` : '별똥별 피하기', s.w / 2, s.h / 2 - 14); g.font = '13px Mona12, Gulim, monospace'; g.fillText('화면 클릭/터치로 시작 · 드래그 또는 ← → 이동', s.w / 2, s.h / 2 + 16, s.w - 20); }
    });
    let overAt = 0;
    const move = e => { const r = view.c.getBoundingClientRect(); me = clamp((e.clientX - r.left) / r.width, .03, .97); };
    view.c.addEventListener('pointerdown', e => { if (state === 'over' && performance.now() - overAt < 300) return; move(e); start(); });
    view.c.addEventListener('pointermove', e => { if (state === 'run') move(e); });
    const key = e => { if (!e.key.startsWith('Arrow')) return; e.preventDefault(); keys[e.key] = e.type === 'keydown'; };
    addEventListener('keydown', key); addEventListener('keyup', key);
    tools.append(btn('▶ 시작', start));
    return () => { view.stop(); removeEventListener('keydown', key); removeEventListener('keyup', key); };
  }

  /* ───── 버그 잡기 ───── */
  function whack() {
    const ui = el('div', 'dr-ui'), info = el('p'), grid = el('div', 'dr-holes');
    let score = 0, left = 0, timer = null, spawn = null, active = -1, kind = '';
    const paint = () => info.textContent = `남은 시간 ${left}초 · 점수 ${score} · 최고 ${best.get('whack')}\n🐛는 잡고 💖는 건드리지 마!`;
    info.style.whiteSpace = 'pre-line';
    const holes = Array.from({ length: 9 }, (_, i) => {
      const b = btn('', () => { if (i !== active || !left) return; score = Math.max(0, score + (kind === '🐛' ? 1 : -3)); b.textContent = kind === '🐛' ? '💥' : '💔'; active = -1; paint(); });
      b.setAttribute('aria-label', `구멍 ${i + 1}`); grid.append(b); return b;
    });
    const stop = () => { clearInterval(timer); clearTimeout(spawn); };
    const pop = () => {
      holes.forEach(h => h.textContent = '');
      active = Math.floor(Math.random() * 9); kind = Math.random() < .8 ? '🐛' : '💖'; holes[active].textContent = kind;
      spawn = setTimeout(pop, Math.max(430, 900 - score * 15));
    };
    const start = btn('▶ 30초 시작', () => {
      stop(); score = 0; left = 30; paint(); pop();
      timer = setInterval(() => { if (--left <= 0) { left = 0; stop(); holes.forEach(h => h.textContent = ''); active = -1; if (score > best.get('whack')) best.set('whack', score); } paint(); }, 1000);
    });
    paint(); ui.append(info, grid, start); stage.append(ui);
    return stop;
  }

  /* ───── 카드 짝맞추기 ───── */
  function memory() {
    const ui = el('div', 'dr-ui'), info = el('p'), grid = el('div', 'dr-cards');
    let open = [], moves = 0, found = 0, wait = null;
    function reset() {
      clearTimeout(wait); open = []; moves = 0; found = 0; grid.replaceChildren(); paint();
      const icons = ['🐶', '🌙', '⭐', '🍓', '🎮', '👾', '🍩', '🚀'];
      const deck = [...icons, ...icons].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      deck.forEach((icon, i) => {
        const b = btn('?', () => {
          if (open.length === 2 || b.textContent !== '?') return;
          b.textContent = icon; open.push(b);
          if (open.length < 2) return;
          moves++;
          if (open[0].textContent === open[1].textContent) { open.forEach(c => c.classList.add('done')); open = []; if (++found === 8) { const old = best.get('memory'); if (!old || moves < old) best.set('memory', moves); } paint(); }
          else { paint(); wait = setTimeout(() => { open.forEach(c => c.textContent = '?'); open = []; }, 700); }
        });
        b.setAttribute('aria-label', `카드 ${i + 1}`); grid.append(b);
      });
    }
    function paint() { const b = best.get('memory'); info.textContent = found === 8 ? `전부 성공! ${moves}번 만에 클리어 🎉` : `시도 ${moves}번 · 최고 ${b ? b + '번' : '-'}`; }
    ui.append(info, grid, btn('↻ 다시 섞기', reset)); stage.append(ui); reset();
    return () => clearTimeout(wait);
  }

  /* ───── 반응속도 ───── */
  function reaction() {
    const ui = el('div', 'dr-ui'), info = el('p');
    let state = 'idle', timer = null, at = 0;
    const pad = el('button', 'dr-react', '눌러서 시작'); pad.type = 'button';
    const show = () => { const b = best.get('react'); info.textContent = `최고 기록 ${b ? b + 'ms' : '-'}`; };
    const paint = (text, bg) => { pad.textContent = text; pad.style.background = bg; };
    const hit = () => {
      if (state === 'wait') { clearTimeout(timer); state = 'idle'; paint('너무 빨라! 다시 누르기', '#7a2450'); }
      else if (state === 'go') { const ms = Math.round(performance.now() - at), old = best.get('react'); if (!old || ms < old) best.set('react', ms); state = 'idle'; paint(`${ms}ms! ${ms < 250 ? '번개다⚡' : ms < 400 ? '꽤 빠른데?' : '졸려…?'}  (다시)`, '#1b1745'); show(); }
      else { state = 'wait'; paint('초록색이 되면 눌러!', '#6b2f2f'); timer = setTimeout(() => { state = 'go'; at = performance.now(); paint('지금!!!', '#12864f'); }, rand(1200, 4000)); }
    };
    pad.addEventListener('pointerdown', hit);
    pad.addEventListener('click', e => { if (e.detail === 0) hit(); });
    show(); ui.append(info, pad); stage.append(ui);
    return () => clearTimeout(timer);
  }

  const rooms = [['pet', '🤖 미니미랑 놀기', petRoom], ['dodge', '☄️ 별똥별 피하기', dodge], ['whack', '🐛 버그 잡기', whack], ['memory', '🃏 짝맞추기', memory], ['react', '⚡ 반응속도', reaction]];

  function stopRoom() { if (cleanup) cleanup(); cleanup = null; }
  function show(id) {
    stopRoom(); current = id; stage.replaceChildren(); tools.replaceChildren();
    [...tabs.children].forEach(b => b.classList.toggle('on', b.dataset.id === id));
    cleanup = rooms.find(r => r[0] === id)[2]();
    tools.style.display = tools.children.length ? '' : 'none';
  }

  function build() {
    const style = el('style'); style.textContent = css; document.head.append(style);
    dlg = el('dialog'); dlg.id = 'devroom'; dlg.setAttribute('aria-label', '개발자 창');
    const head = el('div', 'dr-head');
    head.append(el('div', 'dr-title', '✦ 개발자 창 ✦'), btn('나가기 ×', () => dlg.close()));
    tabs = el('div', 'dr-tabs'); tools = el('div', 'dr-tools'); stage = el('div', 'dr-stage');
    for (const [id, name] of rooms) { const b = btn(name, () => show(id)); b.dataset.id = id; tabs.append(b); }
    dlg.append(head, tabs, tools, stage); document.body.append(dlg);
    dlg.addEventListener('close', () => { stopRoom(); stage.replaceChildren(); });
  }

  window.DevRoom = {
    open() { if (!dlg) build(); if (dlg.open) return; dlg.showModal(); show(current); },
    close() { if (dlg?.open) dlg.close(); }
  };
})();
