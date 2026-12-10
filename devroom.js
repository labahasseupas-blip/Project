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
  .dr-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:2px solid #6f63d9;background:linear-gradient(90deg,#1a1050,#3a1260,#0e2a58,#1a1050);background-size:300% 100%;animation:dr-flow 9s linear infinite}
  @keyframes dr-flow{to{background-position:300% 0}}
  .dr-title{font-size:clamp(17px,4.5vw,25px);font-weight:700;text-shadow:2px 0 #ff4fd8,-2px 0 #4ff5ff;white-space:nowrap}
  .dr-tabs,.dr-tools{display:flex;gap:8px;padding:10px 16px;overflow-x:auto;flex:none}
  .dr-stage{position:relative;flex:1;min-height:clamp(250px,52vh,560px);margin:0 16px 14px;border:2px solid #6f63d9;background:#0b0926;box-shadow:0 0 28px #6f63d988,inset 0 0 40px #000;contain:strict}
  .dr-stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
  .dr-ui{position:absolute;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;padding:16px;text-align:center}
  .dr-ui p{margin:0;line-height:1.7;max-width:min(92vw,760px);overflow-wrap:anywhere}
  @media (max-width:600px){#devroom .dr-head{padding:9px 10px}.dr-tabs,.dr-tools{padding:7px 9px;gap:6px}.dr-stage{margin:0 8px 8px;min-height:clamp(230px,48vh,430px)}#devroom button{font-size:11px;padding:7px 9px}.dr-title{font-size:clamp(15px,5vw,21px)}}
  .dr-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
  .dr-cards{display:grid;grid-template-columns:repeat(4,minmax(52px,72px));gap:8px}
  #devroom .dr-cards button{height:72px;padding:0;font-size:28px}
  #devroom .dr-cards button.done{background:#164a3a;border-color:#7dffb0}
  .dr-holes{display:grid;grid-template-columns:repeat(3,minmax(70px,96px));gap:10px}
  #devroom .dr-holes button{height:84px;font-size:36px;touch-action:manipulation}
  #devroom .dr-react{width:min(430px,100%);height:210px;font-size:19px}
  #devroom button:disabled{opacity:.35;cursor:default;box-shadow:none}
  .dr-hdlg{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;flex-direction:column;gap:8px;padding:10px 12px;background:#000d;border-bottom:2px solid #fff}
  .dr-hdlg[hidden]{display:none}
  .dr-hdlg p{margin:0;font-size:14px;line-height:1.6;white-space:pre-line}
  .dr-hdlg .dr-row{justify-content:flex-start}
  #devroom.mono{background:#000}
  #devroom.mono::before{background:repeating-linear-gradient(0deg,#0000 0 3px,#ffffff0d 3px 4px)}
  #devroom.mono .dr-head{background:#000;border-bottom-color:#fff;animation:none}
  #devroom.mono .dr-title{text-shadow:2px 0 #888,-2px 0 #444}
  #devroom.mono button{background:#000;color:#fff;border-color:#fff;box-shadow:3px 3px 0 #444}
  #devroom.mono button:hover{background:#fff;color:#000;border-color:#fff}
  #devroom.mono button.on{background:#fff;color:#000}
  #devroom.mono .dr-stage{border-color:#fff;background:#000;box-shadow:0 0 24px #ffffff3a,inset 0 0 40px #000}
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
      const r = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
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
  function petRoom(withTwin = false) {
    let zeroG = false, dance = 0, hat = 0, mood = 'idle', moodUntil = 0, line = '', lineUntil = 0;
    let held = null, heldTwin = null, pointer = { x: 0, y: 0 }, twinPointer = { x: 0, y: 0 }, calm = 0, twinCalm = 0, walkX = null, nextIdle = 0, nextDuoTalk = performance.now() + 3800, affection = 0;
    const keys = Object.create(null);
    const foods = [], bits = [], pts = {}, sticks = [], twinPts = {}, twinSticks = [];
    let ready = false;
    const talk = (t, ms = 2600) => { line = t; lineUntil = performance.now() + ms; };
    const feel = (m, ms) => { mood = m; moodUntil = performance.now() + ms; };
    const burst = (x, y, ch, n = 8) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rand(-2.5, 2.5), vy: rand(-4, -1), life: 60, ch }); };

    function buildRig(target, links, x, f) {
      const add = (n, dx, dy, r) => target[n] = { x: x + dx, y: f + dy, px: x + dx, py: f + dy, r };
      add('head', 0, -112, 32); add('chest', 0, -66, 14); add('hip', 0, -38, 12);
      add('lh', -38, -48, 9); add('rh', 38, -48, 9); add('lf', -18, 0, 9); add('rf', 18, 0, 9);
      [['head', 'chest'], ['chest', 'hip'], ['chest', 'lh'], ['chest', 'rh'], ['hip', 'lf'], ['hip', 'rf'], ['head', 'hip']]
        .forEach(([a, b]) => links.push([target[a], target[b], Math.hypot(target[a].x - target[b].x, target[a].y - target[b].y)]));
    }
    function build(w, h) {
      const f = h - 46;
      buildRig(pts, sticks, withTwin ? w / 2 - 90 : w / 2, f); if (withTwin) buildRig(twinPts, twinSticks, w / 2 + 90, f);
      ready = true;
      talk(withTwin ? '왔구나! 이곳은 클로드네 집이야. 미니미와 클로드 쌍둥이를 둘 다 잡아 놀아줘!' : '왔구나! 오늘은 미니미 혼자 놀이터를 지켜. 잡아서 놀아줘!', 4200);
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

      if (!held && !zeroG) {
        // 미니미는 방향키만 사용한다.
        const dir = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
        if (dir) {
          for (const p of Object.values(pts)) { p.x += dir * 2.6; p.px += dir * 2.6; }
          walkX = null; calm = 0;
        }
      }
      if (withTwin && !heldTwin && !zeroG) {
        // 클로드는 WASD만 사용한다. 두 캐릭터의 입력이 서로 섞이지 않는다.
        const twinDir = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
        if (twinDir) {
          for (const p of Object.values(twinPts)) { p.x += twinDir * 2.6; p.px += twinDir * 2.6; }
          twinCalm = 0;
        } else twinCalm++;
      }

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

      /* 클로드 쌍둥이도 같은 래그돌 물리로 움직인다. */
      const twinFloor = floor;
      if (withTwin) for (const p of Object.values(twinPts)) {
        const vx = (p.x - p.px) * .985, vy = (p.y - p.py) * .985;
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + (zeroG ? 0 : .5);
      }
      if (heldTwin) { heldTwin.x += (twinPointer.x - heldTwin.x) * .55; heldTwin.y += (twinPointer.y - heldTwin.y) * .55; }
      if (withTwin) for (let i = 0; i < 7; i++) {
        for (const [a, b, len] of twinSticks) {
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, f = (d - len) / d / 2;
          a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
        }
        for (const p of Object.values(twinPts)) {
          const bottom = twinFloor - (p.r > 20 ? p.r : 3);
          if (p.y > bottom) { p.y = bottom; p.py = p.y; p.px += (p.x - p.px) * .3; }
          if (p.y < p.r) { p.y = p.r; p.py = p.y; }
          if (p.x < p.r || p.x > s.w - p.r) { const v = p.x - p.px; p.x = clamp(p.x, p.r, s.w - p.r); p.px = p.x + v * .6; }
        }
      }

      for (const f of foods) { f.vy += .35; f.y = Math.min(floor - 10, f.y + f.vy); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.x += b.vx; b.y += b.vy; b.vy += .09; if (--b.life < 0) bits.splice(i, 1); }
      if (now > nextDuoTalk && withTwin && now > lineUntil && !held && !heldTwin) {
        nextDuoTalk = now + rand(3800, 7200);
        talk(pick([
          '미니미: 클로드, 내 간식 건드렸지?\n클로드: 한 입만 먹었어! 진짜 한 입!',
          '클로드: 내가 먼저 갈 거야!\n미니미: 방향키는 내 쪽이거든? 줄 서!',
          '미니미: 우리 오늘은 사이좋게 놀자.\n클로드: 좋아! 근데 춤은 내가 더 잘 춰.',
          '클로드: A나 D를 누르면 내가 움직여!\n미니미: 나는 방향키야. 헷갈리면 안 돼!',
          '미니미: 너 자꾸 내 쪽으로 오잖아!\n클로드: 쌍둥이라서 자석처럼 붙는 거야~',
          '클로드: 잡아서 끌어도 괜찮아.\n미니미: 둘 다 드래그할 수 있으니까 살살 해줘!',
          '미니미: 방금 내가 더 높이 뛰었지?\n클로드: 착지 소리는 내가 더 멋있었거든!',
          '클로드: 내 왼쪽으로 와! 거긴 별이 예뻐.\n미니미: 네 왼쪽인지 내 왼쪽인지부터 정해!',
          '미니미: 너 내 대사를 따라 하지 마!\n클로드: 쌍둥이니까 말투도 닮는 거지.',
          '클로드: 오늘은 내가 대장이다!\n미니미: 그럼 간식 배급부터 공평하게 해.',
          '미니미: 아까 나 밀었어?\n클로드: 밀린 게 아니라 멋지게 이동한 거야.',
          '클로드: 우리 누가 먼저 벽에 닿나 내기할래?\n미니미: 좋아, 대신 반칙하면 바로 고발이야!',
          '미니미: 드래그로 나를 하늘까지 올려줘!\n클로드: 나는 너무 높으면 멀미하니까 낮게 부탁해.',
          '클로드: 네가 웃으면 나도 웃겨.\n미니미: 그건 내가 웃긴 게 아니라 네가 넘어져서야.',
          '미니미: 같이 춤추면 박자가 안 맞아.\n클로드: 그럼 네가 내 박자에 맞춰!',
          '클로드: 오늘의 규칙은 서로 놀리기 금지야.\n미니미: 방금 네가 먼저 놀렸잖아!',
          '미니미: 우리 진짜 닮았다는 말 많이 듣지?\n클로드: 응, 근데 나는 조금 더 귀여워.',
          '클로드: 싸우지 말고 하이파이브!\n미니미: 손 잡아당기지는 말고 살짝만!'
        ]), 4200);
      }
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

      /* 클로드: 클로드네 집에서만 등장하는 미니미의 쌍둥이 */
      if (withTwin) { const Q = twinPts, twinLimb = (a, b, w, col) => { g.lineCap = 'round'; g.strokeStyle = '#171235'; g.lineWidth = w + 6; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
      twinLimb(Q.hip, Q.lf, 11, '#e16b9c'); twinLimb(Q.hip, Q.rf, 11, '#e16b9c');
      dot(Q.lf.x, Q.lf.y - 3, 8, '#8ffcff'); dot(Q.rf.x, Q.rf.y - 3, 8, '#8ffcff');
      twinLimb(Q.chest, Q.lh, 9, '#ffb4d1'); twinLimb(Q.chest, Q.rh, 9, '#ffb4d1'); twinLimb(Q.chest, Q.hip, 25, '#ffb4d1');
      dot(Q.lh.x, Q.lh.y, 8, '#fff4e4'); dot(Q.rh.x, Q.rh.y, 8, '#fff4e4');
      g.fillStyle = '#fff4e4'; g.strokeStyle = '#171235'; g.lineWidth = 3; g.beginPath(); g.arc(Q.head.x, Q.head.y, 32, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#4d1d55'; g.fillRect(Q.head.x - 24, Q.head.y - 15, 48, 33); g.fillStyle = '#ffe66d';
      g.fillRect(Q.head.x - 15, Q.head.y - 9, 7, 10); g.fillRect(Q.head.x + 8, Q.head.y - 9, 7, 10); g.fillRect(Q.head.x - 6, Q.head.y + 9, 12, 3);
      g.font = '11px Mona12, Gulim, monospace'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('클로드', Q.head.x, Q.head.y - 43); }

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
      if (!ready || !pts.head) return;
      const p = at(e), h = pts.head;
      const body = Object.values(pts);
      const minX = Math.min(...body.map(q => q.x)) - 24, maxX = Math.max(...body.map(q => q.x)) + 24;
      const minY = Math.min(...body.map(q => q.y)) - 24, maxY = Math.max(...body.map(q => q.y)) + 18;
      const inMini = p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
      let inClaude = false, twinHead = null;
      if (withTwin) { const twinBody = Object.values(twinPts); twinHead = twinPts.head; const twinMinX = Math.min(...twinBody.map(q => q.x)) - 24, twinMaxX = Math.max(...twinBody.map(q => q.x)) + 24; const twinMinY = Math.min(...twinBody.map(q => q.y)) - 24, twinMaxY = Math.max(...twinBody.map(q => q.y)) + 18; inClaude = p.x >= twinMinX && p.x <= twinMaxX && p.y >= twinMinY && p.y <= twinMaxY; }
      if (!inMini && !inClaude) return;
      if (withTwin && inClaude && (!inMini || Math.abs(p.x - twinHead.x) < Math.abs(p.x - h.x))) { heldTwin = twinHead; twinPointer.x = p.x; twinPointer.y = p.y; }
      else { held = h; pointer.x = p.x; pointer.y = p.y; }
      view.c.setPointerCapture(e.pointerId); view.c.style.cursor = 'grabbing';
      talk(withTwin ? pick(['미니미: 잡혔다! 어디로 갈까?', '클로드: 살살 끌어줘~ 우리 쌍둥이잖아!', '둘이 같이 놀면 더 재밌다!']) : pick(['미니미: 잡혔다! 어디로 갈까?', '미니미: 살살 끌어줘~', '혼자 놀아도 재밌다!']), 2600);
    });
    view.c.addEventListener('pointermove', e => {
      if (!held && !heldTwin) return;
      const p = at(e); pointer.x = p.x; pointer.y = p.y;
      if (withTwin) { twinPointer.x = p.x; twinPointer.y = p.y; }
    });
    const releaseGrab = () => { if (!held && !heldTwin) return; held = null; heldTwin = null; view.c.style.cursor = 'grab'; talk(withTwin ? pick(['미니미: 여기 좋다! 잠깐 쉬자.', '클로드: 다음엔 저쪽도 가보자!', '쌍둥이 산책 완료!']) : pick(['미니미: 여기 좋다! 잠깐 쉬자.', '미니미: 저쪽으로 가볼까?', '혼자 산책 완료!']), 2800); };
    view.c.addEventListener('pointerup', releaseGrab); view.c.addEventListener('pointercancel', releaseGrab);
    view.c.style.cursor = 'grab';
    const jump = group => { for (const p of Object.values(group)) { p.y -= 9; p.py -= 15; } };
    const key = e => {
      const k = e.key.toLowerCase();
      if (!['arrowleft','arrowright','arrowup','a','d','w'].includes(k)) return;
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat && !keys[k]) {
        if (k === 'arrowup') jump(pts);
        if (withTwin && k === 'w') jump(twinPts);
      }
      keys[k] = e.type === 'keydown';
    };
    addEventListener('keydown', key); addEventListener('keyup', key);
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

  /* ───── 클로드네 집 (기존 구조 · 색상 복원) ───── */
  function house() {
    const ORDER = ['yard', 'living', 'kitchen', 'bed'];
    const NAME = { yard: '마당', living: '거실', kitchen: '주방', bed: '내 방' };
    const SLOT = ['아침', '낮', '저녁', '밤'];
    const WH = '#f7f1ff', BK = '#261548', BED_FX = .8;
    const HOUSE = { wall:'#6f4f9e', roof:'#9a6bd0', door:'#4b3275', wood:'#9b6680', wood2:'#76508f', leaf:'#496c75', metal:'#79c7d2', sofa:'#80518f', screen:'#403477', sheet:'#f2c9e4', kitchen:'#9c6b84', floor:'#322050', glow:'#ffd38a' };
    const S = {
      room: 'yard', x: 90, face: 1, ph: 0, target: null, pending: null, acts: 0, love: 0, money: 0, batt: 100,
      tv: false, lights: true, lying: false, busy: false, fade: 0, fadeTo: 0, fadeCb: null, W: 450,
      ban: false, wifi: true, phoneOn: false, hidden: false, warn: false, warnUntil: 0, nextCheck: 0, drain: 0,
      post: null, fun: 0, dim: false
    };
    const visit = { on: false, x: 0, tx: 0, cb: null };
    const seen = new Set(), keys = {};
    let grabbed = false, grabOffset = 0, nextClaudeTalk = performance.now() + 4200;
    let hideT = 0, modal = false;

    const slot = () => Math.floor(S.acts / 3) % 4;
    const day = () => Math.floor(S.acts / 12) + 1;
    const momRoom = () => ['kitchen', 'living', 'kitchen', 'living'][slot()];
    const momHere = () => momRoom() === S.room;
    const momX = W => (S.room === 'living' ? .83 : .64) * W;
    const bedX = () => BED_FX * S.W;
    const pass = (n = 1) => { const a = slot(); S.acts += n; return slot() !== a ? `\n(시간이 흘러 ${SLOT[slot()]}이 되었다)` : ''; };
    const geo = s => { const k = clamp((s.h - 44) / 300, .55, 1.15); return { k, W: s.w / k, fy: s.h - 44 }; };

    /* 그리기 도구 */
    const R = (g, x, y, w, h, f, s, lw = 2) => { if (f) { g.fillStyle = f; g.fillRect(x, y, w, h); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.strokeRect(x, y, w, h); } };
    const C = (g, x, y, r, f, s, lw = 2) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); } };
    const T = (g, t, x, y, size = 12, col = WH, al = 'center') => { g.font = `${size}px Mona12, Gulim, monospace`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); };
    const tag = (g, t, x, y) => { g.font = '11px Mona12, Gulim, monospace'; const w = g.measureText(t).width + 12; R(g, x - w / 2, y - 9, w, 18, BK, WH, 1); T(g, t, x, y, 11); };
    const wrap = (g, text, maxW) => { const out = []; let line = ''; for (const ch of text) { if (g.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch; } if (line) out.push(line); return out; };

    /* ── 대사창 ── */
    const ui = el('div', 'dr-hdlg'), msg = el('p'), opts = el('div', 'dr-row');
    ui.hidden = true; ui.append(msg, opts); stage.append(ui);
    function closeUi() { clearTimeout(hideT); ui.hidden = true; modal = false; opts.replaceChildren(); }
    function say(text, choices) {
      clearTimeout(hideT); msg.textContent = text; opts.replaceChildren(); ui.hidden = false;
      if (choices && choices.length) { modal = true; for (const [t, f] of choices) opts.append(btn(t, () => { closeUi(); if (f) f(); })); }
      else { modal = false; hideT = setTimeout(closeUi, 2400 + text.length * 45); }
    }
    function talk(lines, done) {
      let i = 0;
      const next = () => { if (i >= lines.length) { if (done) done(); return; } const last = i === lines.length - 1; say(lines[i++], [[last ? '■ 끝' : '▶ 다음', next]]); };
      next();
    }

    /* ── 아래 도구 줄 ── */
    function refreshTools() {
      tools.replaceChildren(); tools.style.display = '';
      if (S.lying) {
        if (S.phoneOn) {
          tools.append(btn('▼ 스크롤', scroll));
          if (S.warn && !S.hidden) tools.append(btn('! 숨기기', hide));
          tools.append(btn('■ 폰 끄기', () => { const was = S.warn; phoneOff(); say(was ? '폰을 껐다. 발소리가 멀어져 갔다… 휴.' : '폰을 껐다. 이불 속이 다시 깜깜하다.'); }));
        } else tools.append(btn('▣ 몰래 폰 하기', phoneStart), btn('○ 잠들기', sleepNow), btn('▲ 일어나기', getUp));
      } else for (const id of ORDER) { const b = btn(NAME[id], () => travel(id)); if (id === S.room) b.classList.add('on'); tools.append(b); }
      if (S.busy) [...tools.children].forEach(b => b.disabled = true);
    }

    /* ── 이동 ── */
    function go(id, from) {
      if (S.busy || S.lying) return;
      S.busy = true; S.target = null; S.pending = null; closeUi(); refreshTools();
      S.fadeTo = 1;
      S.fadeCb = () => {
        S.room = id; S.x = from < 0 ? 50 : Math.max(60, S.W - 50); S.face = from < 0 ? 1 : -1; S.fadeTo = 0;
        S.fadeCb = () => { S.busy = false; refreshTools(); enter(id); };
      };
    }
    const HINT = { yard: '클로드네 집 앞 마당이다.\n클로드를 잡아서 끌거나 A/S로 걸어 보자!\n오른쪽 문을 누르면 집 안으로 들어간다.', living: '거실이다. TV, 소파, 그리고 엄마를 눌러 보자.', kitchen: '주방이다. 냉장고와 식탁을 눌러 보자.', bed: '내 방이다. 침대에 누우면 엄마가 잘 자라고 해줄 거야…' };
    function enter(id) { say(seen.has(id) ? NAME[id] : HINT[id]); seen.add(id); }
    function travel(id) { if (modal || S.busy || S.lying || id === S.room) return; go(id, ORDER.indexOf(id) > ORDER.indexOf(S.room) ? -1 : 1); }
    function walkTo(x, fn) { S.target = clamp(x, 28, S.W - 28); S.pending = fn; }

    /* ── 엄마와 수다 ── */
    const GREET = ['엄마: 좋은 아침~ 잘 잤니?', '엄마: 점심 먹었어? 뭐 하고 놀았니?', '엄마: 저녁 준비 중이야. 곧 밥 먹자!', '엄마: 아직 안 잤어? 이제 슬슬 자야지~'];
    const CHAT = [
      ['엄마: 어제 뉴스에서 봤는데, 고양이가 시장 선거에 나갔대~', '나: 진짜? 표 많이 받았어?'],
      ['엄마: 옆집 강아지가 또 우리 마당에 왔더라.', '나: 걔 우리 강아지랑 친구야!'],
      ['엄마: 엄마도 어릴 때 밤에 몰래 폰 했었어. 비밀이다?', '나: …오, 엄마도?'],
      ['엄마: 요즘 학교는 어때?', '나: 재밌어! 급식이 제일 재밌어.'],
      ['엄마: 주말에 어디 갈까?', '나: 바다! 아니 놀이공원! 아니 집!']
    ];
    function momTalk() {
      say(GREET[slot()], [
        ['수다 떨기', () => { S.love++; talk(pick(CHAT), momTalk); }],
        ['배고파요', () => talk(slot() === 2 ? ['엄마: 곧 저녁이야, 조금만 참아~'] : Math.random() < .5 ? ['엄마: 어휴, 옜다. 간식 먹어.', '(과자를 받았다! 바삭바삭 냠냠)'] : ['엄마: 밥 먹기 전엔 안 돼~', '(풀이 죽었다…)'], momTalk)],
        ['용돈 주세요', () => { if (Math.random() < .5) { S.money += 500; talk(['엄마: 옜다, 500원. 아껴 써~', '(500원을 받았다!)'], momTalk); } else talk(['엄마: 지난번 준 거 벌써 다 썼니?', '(용돈은 없었다…)'], momTalk); }],
        ['폰 해도 돼요?', () => talk(Math.random() < .5 ? ['엄마: 흠… 딱 30분만이다?', '(허락받았다! …지만 밤엔 어차피 자야 한다)'] : ['엄마: 안 돼. 숙제부터 하고!', '(거절당했다… 몰래 해야겠다)'], momTalk)],
        ['안아주세요', () => { S.love += 2; talk(['엄마가 꼭 안아줬다. 따뜻하다…'], momTalk); }],
        ['그만 말하기', () => say('엄마: 그래, 잘 놀아~' + pass())]
      ]);
    }

    /* ── 물건 반응 ── */
    const SHOWS = ['TV: 뉴스 — 오늘은 전국이 맑겠습니다.', 'TV: 만화 — 로봇 강아지가 우주를 구한다!', 'TV: 요리 프로 — 라면 한 그릇의 비밀.', 'TV: 퀴즈쇼 — "미니미의 정식 이름은?" (정답: 모른다)'];
    function tvAct() { S.tv = !S.tv; const tail = pass(); if (S.tv) say(pick(SHOWS) + (momHere() && slot() === 3 ? '\n엄마: TV 그만 보고 자야지~' : '') + tail); else say('TV를 껐다. 조용하다.' + tail); }
    function sofaAct() { say(pick(['소파에 풀썩 앉았다. 푹신하다…', '소파에 누워 천장을 봤다. 얼룩이 고양이처럼 생겼다.', '앉아 있자니 졸리다. 하지만 침대가 더 좋다.']) + pass()); }
    function fridgeAct() { say(pick(['우유를 한 잔 마셨다. 시원하다!', '푸딩을 발견했다! 냠냠.', '치킨이 남아 있다! …내일 먹어야지.', '텅 비었다. 장을 봐야겠다.', '반찬통만 가득하다. 아무것도 안 땡긴다…']) + pass()); }
    function tableAct() {
      if (slot() === 2 && momHere()) talk(['엄마: 밥 먹자~ 손 씻고 왔지?', '오늘 메뉴: ' + pick(['된장찌개와 계란말이', '카레라이스', '김치볶음밥', '돈가스']) + '!', '냠냠… 맛있다!', '엄마: 맛있어? 많이 먹어~'], () => { S.love++; say('배가 불러서 졸리다…' + pass(2)); });
      else say(pick(['식탁에 앉았다. 조용하다…', '식탁 위 과일을 하나 집어 먹었다.']) + pass());
    }
    function stoveAct() { say(momHere() ? '엄마가 보글보글 요리 중이다. 냄새가 좋다!' : '가스레인지다. 위험하니까 만지지 말자.'); }
    function deskAct() {
      say('컴퓨터를 켰다. 뭘 할까?', [
        ['게임하기', () => say(pick(['게임을 했다! 보스를 한 방에 깼다. 대박!', '게임을 했다… 3판 연속 졌다. 마우스 탓이다.', '랭킹 1위 달성! (엄마한테는 비밀)', '게임하다 보니 시간 가는 줄 몰랐다.']) + pass())],
        ['숙제하기', () => { if (Math.random() < .6) { S.love++; say('숙제 끝! 엄마가 좋아하겠다. (♥+1)' + pass()); } else say('숙제하다 졸았다… 반밖에 못 했다.' + pass()); }],
        ['그만두기', null]
      ]);
    }
    const windowAct = () => say(['아침 햇살이 눈부시다. 새가 지저귄다.', '한낮이다. 하늘이 높다.', '노을이 진다. 저녁 냄새가 난다.', '달이 떴다. 별이 반짝반짝.'][slot()]);
    const switchAct = () => { S.lights = !S.lights; say(S.lights ? '딸깍! 불을 켰다.' : '딸깍! 불을 껐다. 어둡다…'); };

    /* ── 침대 · 잘자 · 몰래 폰 ── */
    const GOODNIGHT = [
      ['엄마: 이제 자야지~ 내일 또 놀자.', '엄마: 잘 자, 우리 미니미. 좋은 꿈 꿔~'],
      ['엄마: 오늘도 수고했어. 이불 잘 덮고~', '엄마: 폰은 하지 말고 자는 거다? 잘 자~'],
      ['엄마: 어머, 벌써 눈이 감기네.', '엄마: 잘 자~ 사랑해. 불 끌게?']
    ];
    const POSTS = ['고양이가 키보드 위에서 잠들어 버렸다', '10분 만에 끝내는 라면 레시피', '오늘의 웃긴 영상 모음 #37', '새벽에 보면 더 웃긴 영상', '강아지가 처음 눈을 본 반응', '3분 코딩: 버그가 사라지는 마법', '밤에 폰 보면 안 되는 이유 (보는 중)', '클로드 미니미의 하루 브이로그', '엄마 몰래 보는 영상 TOP 10', '비 오는 날 듣기 좋은 노래'];
    const newPost = () => ({ title: pick(POSTS), likes: `${Math.floor(rand(1, 99))}.${Math.floor(rand(0, 9))}만` });

    function leave(next) { visit.tx = -50; visit.cb = () => { visit.on = false; if (next) next(); }; }
    function lieDown() {
      S.busy = true; S.lying = true; S.target = null; S.pending = null; refreshTools();
      const wasDay = slot() < 3;
      if (wasDay) S.acts = Math.floor(S.acts / 12) * 12 + 9;
      say(wasDay ? '침대에 눕자 스르르 졸음이 몰려왔다…\n눈을 떠 보니 어느새 밤이다.' : '침대에 누웠다. 이불이 포근하다…', [['▶', momComes]]);
    }
    function momComes() {
      visit.on = true; visit.x = -30; visit.tx = bedX() - 78;
      visit.cb = () => talk(pick(GOODNIGHT), () => { S.lights = false; S.love++; leave(() => { S.busy = false; refreshTools(); say('딸깍. 방이 어두워졌다…\n이불 속은 따뜻하고, 베개 밑엔 폰이 있다.'); }); });
    }
    function getUp() { S.lying = false; S.phoneOn = false; S.x = Math.max(40, bedX() - 110); S.face = -1; refreshTools(); say('이불을 걷고 일어났다.' + (S.lights ? '' : '\n방이 어둡다. 전등 스위치를 눌러볼까?')); }
    function phoneStart() {
      if (S.ban) return say('폰은 엄마가 가져갔다…\n내일 아침에 돌려받자.');
      if (S.batt <= 0) return say('배터리가 다 닳았다… 충전이 필요하다.');
      const now = performance.now();
      S.phoneOn = true; S.hidden = false; S.post = newPost(); S.nextCheck = now + rand(7000, 12000); S.drain = now + 1500;
      refreshTools(); say('이불 속에서 몰래 폰을 켰다…\n(밝기 최저. 엄마한테 들키면 안 돼!)');
    }
    function phoneOff() { S.phoneOn = false; S.warn = false; S.hidden = false; refreshTools(); }
    function scroll() {
      if (!S.wifi) return say('인터넷 연결이 없다…\n와이파이가 꺼졌다.');
      S.post = newPost(); S.fun++;
      if (S.fun % 6 === 0) say('눈이 점점 감긴다…\n근데 하나만 더…');
    }
    function hide() { S.hidden = true; refreshTools(); say('폰을 이불 속에 숨겼다…\n눈을 꼭 감고 자는 척!'); }

    const finish = (extra = 0) => leave(() => { S.busy = false; S.hidden = false; S.nextCheck = performance.now() + rand(9000, 15000) + extra; refreshTools(); });
    /* 엄마가 도와주는 경우 */
    const HELPS = [
      { t: ['엄마: 어머, 폰 배터리 얼마 안 남았네…', '엄마가 몰래 충전기를 꽂아줬다. (배터리 100%)', '엄마: 딱 10분만이다? 약속!'], fx: () => { S.batt = 100; } },
      { t: ['엄마가 슬금슬금 이불 속으로 들어왔다.', '엄마: …이 고양이 영상 진짜 귀엽다. 하나만 더 보자.', '(엄마랑 같이 보니까 두 배로 재밌다!)'], fx: () => { S.love += 2; S.fun += 3; } },
      { t: ['엄마: 눈 나빠져. 화면 어둡게 해줄게.', '엄마가 야간 모드를 켜줬다. 눈이 편안하다.'], fx: () => { S.dim = true; } },
      { t: ['엄마가 문을 열었다. 이불 속에서 빛이 새어 나온다…', '엄마: …(못 본 척) 잘 자라~', '엄마는 조용히 문을 닫아줬다. 살았다!'], fx: () => { S.love++; }, extra: 4000 },
      { t: ['엄마: 소리 새어 나가잖아. 이어폰 써.', '엄마가 이어폰을 건네줬다. 이제 들킬 걱정이 줄었다!'], fx: () => { S.love++; }, extra: 9000 }
    ];
    /* 엄마가 안 도와주는 경우 */
    const BUSTS = [
      { t: ['엄마: 아직도 폰 하는 거야?! 이리 내.', '엄마가 폰을 가져가 버렸다…\n(내일 아침에 돌려받는다)'], fx: () => { S.ban = true; S.phoneOn = false; } },
      { t: ['엄마: 불 켠다! 아직도 안 잤어?!', '이어지는 잔소리… (5분)', '엄마: 이제 진짜 자. 안 자면 내일 간식 없다?'], pre: () => { S.lights = true; }, fx: () => { S.phoneOn = false; }, sleep: true },
      { t: ['엄마: 또 인터넷이 끊겼네. 공유기부터 확인해 보자~', '(와이파이가 끊겼다. 인터넷 연결 없음…)'], fx: () => { S.wifi = false; } },
      { t: ['엄마: 눈 나빠진다니까!', '엄마가 폰을 끄고 이불을 꼭 덮어줬다. 토닥토닥…', '(스르르… 잠이 온다…)'], fx: () => { S.phoneOn = false; }, sleep: true }
    ];
    function runOutcome(o) {
      if (o.pre) o.pre();
      talk(o.t, () => { o.fx(); if (o.sleep) leave(() => { S.busy = false; sleepNow(); }); else finish(o.extra || 0); });
    }
    function momEvent() {
      S.busy = true; S.warn = false; refreshTools();
      visit.on = true; visit.x = -30; visit.tx = bedX() - 78;
      visit.cb = () => {
        if (Math.random() < .5) runOutcome(pick(HELPS));
        else if (S.hidden && Math.random() < .5) runOutcome({ t: ['엄마가 방 안을 둘러보다가 이불만 다시 덮어주고 나갔다.', '(안 들켰다… 숨기길 잘했다!)'], fx() {} });
        else runOutcome(pick(BUSTS));
      };
    }
    function tickPhone(now) {
      if (!S.lying || !S.phoneOn || S.busy) return;
      if (now > S.drain) { S.drain = now + 1500; if (--S.batt <= 0) { S.batt = 0; phoneOff(); say('배터리가 다 됐다…\n폰이 꺼졌다.'); return; } }
      if (!S.warn && now > S.nextCheck) { S.warn = true; S.warnUntil = now + 2800; refreshTools(); say('…복도에서 발소리가 들린다.\n저벅… 저벅…  (빨리 숨겨!)'); }
      else if (S.warn && now > S.warnUntil) momEvent();
    }
    function sleepNow() {
      S.busy = true; refreshTools(); say('눈을 감았다… 쿨쿨…');
      S.fadeTo = 1;
      S.fadeCb = () => {
        S.acts = (Math.floor(S.acts / 12) + 1) * 12;
        const was = S.ban, tired = S.fun >= 8;
        Object.assign(S, { lying: false, phoneOn: false, warn: false, hidden: false, lights: true, wifi: true, dim: false, tv: false, ban: false, batt: 100, fun: 0, room: 'bed', face: -1 });
        S.x = Math.max(40, bedX() - 110); S.fadeTo = 0;
        S.fadeCb = () => { S.busy = false; refreshTools(); say(`${day()}일째 아침이다!\n` + (tired ? '밤새 폰을 봤더니 눈이 뻑뻑하다…' : '푹 잤다. 상쾌하다!') + (was ? '\n(엄마가 폰을 돌려줬다)' : '')); };
      };
    }

    /* ── 캐릭터 ── */
    function bot(g, x, o = {}) {
      const s = o.s || 1, sw = o.walk ? Math.sin(o.ph) * 8 : 0, skin = o.skin || WH;
      g.save(); g.translate(x, 0); g.scale((o.dir || 1) * s, s); g.lineCap = 'round'; g.lineJoin = 'round';
      const limb = (x1, y1, x2, y2, w) => { g.strokeStyle = BK; g.lineWidth = w + 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = skin; g.lineWidth = w; g.stroke(); };
      limb(-7, -30, -7 + sw, 0, 6); limb(7, -30, 7 - sw, 0, 6);
      limb(-13, -66, -22 - sw / 2, -44, 5); limb(13, -66, 22 + sw / 2, -44, 5);
      R(g, -14, -72, 28, 44, skin, BK, 3);
      if (o.apron) R(g, -10, -58, 20, 30, '#8a8a8a', BK, 2);
      R(g, -22, -114, 44, 40, skin, BK, 3);
      R(g, -17, -108, 34, 28, BK);
      g.fillStyle = WH; g.strokeStyle = WH; g.lineWidth = 3;
      const e = o.eyes || 'open', blink = Math.floor((o.t || 0) / 130) % 24 === 0;
      for (const ex of [-8, 6]) {
        if (e === 'closed' || (e === 'open' && blink)) g.fillRect(ex, -92, 7, 2);
        else if (e === 'happy') { g.beginPath(); g.moveTo(ex, -90); g.lineTo(ex + 3.5, -96); g.lineTo(ex + 7, -90); g.stroke(); }
        else g.fillRect(ex, -97, 7, 9);
      }
      g.fillRect(-3, -86, 10, 2);
      if (o.bun) C(g, 0, -128, 9, WH, BK, 3);
      else { g.strokeStyle = BK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -114); g.lineTo(0, -126); g.stroke(); C(g, 0, -128, 3, WH, BK, 2); }
      g.restore();
    }

    /* ── 방 물건들 ── */
    function askDoor(to, dir) {
      say('문 앞에 도착했다. 들어갈까요?', [
        ['들어갈래!', () => go(to, dir > 0 ? -1 : 1)],
        ['아니, 나중에', null]
      ]);
    }
    const doorObj = (fx, to, label, dir) => ({
      fx, w: 56, h: 120, act: () => askDoor(to, dir),
      draw(g, x) { R(g, x - 20, -100, 40, 100, HOUSE.door, WH, 3); R(g, x - 13, -92, 26, 86, null, '#555', 1); C(g, x + (dir > 0 ? -10 : 10), -48, 3, WH); tag(g, (dir > 0 ? '▶ ' : '◀ ') + label, x, -114); }
    });
    const OBJ = {
      yard: [
        { fx: .2, w: 90, h: 130, act: () => say(pick(['나뭇잎이 바스락거린다.', '새가 포르르 날아갔다.', '나무가 시원한 그늘을 만들어 준다.'])),
          draw(g, x) { R(g, x - 8, -70, 16, 70, HOUSE.wood, WH, 3); C(g, x, -112, 44, HOUSE.leaf, WH, 3); g.strokeStyle = '#777'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, -112); g.lineTo(x - 6, -100); g.moveTo(x + 14, -125); g.lineTo(x + 24, -112); g.stroke(); } },
        { fx: .38, w: 44, h: 80, act: () => say(pick(['우편함에는 광고 전단뿐이다. "치킨 반값!"', '엄마 앞으로 온 고지서가 있다… 못 본 척하자.', '텅 빈 우편함이다. 내 편지는 언제 오지?'])),
          draw(g, x) { R(g, x - 3, -46, 6, 46, '#777', BK, 2); R(g, x - 18, -72, 36, 26, WH, BK, 3); R(g, x - 10, -64, 20, 3, BK); R(g, x + 14, -86, 4, 16, WH, BK, 2); } },
        { fx: .5, w: 70, h: 56, act: () => say(pick(['멍멍! 꼬리를 흔든다.', '강아지가 손을 핥았다.', '강아지가 공을 물어왔다. 던져줄까?', '…강아지가 졸고 있다.'])),
          draw(g, x, now) { const wag = Math.sin(now / 120) * 6; g.strokeStyle = WH; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 26, -28); g.lineTo(x - 38, -42 + wag); g.stroke(); R(g, x - 26, -32, 48, 22, WH, BK, 3); R(g, x - 22, -12, 7, 12, WH, BK, 2); R(g, x + 10, -12, 7, 12, WH, BK, 2); R(g, x + 14, -50, 24, 22, WH, BK, 3); R(g, x + 30, -42, 10, 8, '#bbb', BK, 2); R(g, x + 25, -44, 4, 4, BK); R(g, x + 12, -56, 8, 14, BK, WH, 2); } },
        { fx: .8, w: 56, h: 120, act: () => askDoor('living', -1),
          draw(g, x) { R(g, x - 20, -100, 40, 100, HOUSE.door, WH, 3); R(g, x - 13, -92, 26, 86, null, '#666', 1); C(g, x + 10, -48, 3, WH); tag(g, '▶ 집 안으로', x, -114); } }
      ],
      living: [
        doorObj(.06, 'yard', '마당', -1),
        { fx: .5, w: 52, h: 150, act: () => say('가족사진이다. 엄마, 나, 강아지가 환하게 웃고 있다.'),
          draw(g, x) { R(g, x - 26, -150, 52, 40, HOUSE.wood2, WH, 3); C(g, x - 10, -132, 6, null, WH, 2); C(g, x + 6, -130, 6, null, WH, 2); C(g, x + 17, -126, 4, null, WH, 2); } },
        { fx: .25, w: 120, h: 110, act: tvAct,
          draw(g, x) {
            R(g, x - 48, -30, 96, 30, HOUSE.wood2, WH, 3); R(g, x - 56, -108, 112, 78, HOUSE.screen, WH, 4);
            if (S.tv) { g.save(); g.beginPath(); g.rect(x - 52, -104, 104, 70); g.clip(); for (let i = 0; i < 14; i++) { g.fillStyle = Math.random() < .5 ? WH : '#777'; g.fillRect(x - 52 + Math.random() * 104, -104 + Math.random() * 70, 10 + Math.random() * 30, 3); } g.restore(); }
            else { g.strokeStyle = '#444'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 40, -96); g.lineTo(x - 18, -104); g.moveTo(x - 44, -86); g.lineTo(x - 30, -92); g.stroke(); }
          } },
        { fx: .57, w: 164, h: 85, act: sofaAct,
          draw(g, x) { R(g, x - 70, -85, 140, 40, HOUSE.sofa, WH, 3); R(g, x - 70, -50, 140, 50, HOUSE.sofa, WH, 3); R(g, x - 86, -62, 18, 62, HOUSE.sofa, WH, 3); R(g, x + 68, -62, 18, 62, HOUSE.sofa, WH, 3); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, -50); g.lineTo(x, 0); g.stroke(); } },
        doorObj(.94, 'kitchen', '주방', 1)
      ],
      kitchen: [
        doorObj(.06, 'living', '거실', -1),
        { fx: .2, w: 64, h: 150, act: fridgeAct,
          draw(g, x) { R(g, x - 32, -150, 64, 150, HOUSE.metal, WH, 3); g.strokeStyle = WH; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 32, -104); g.lineTo(x + 32, -104); g.stroke(); R(g, x + 20, -136, 5, 22, WH); R(g, x + 20, -96, 5, 30, WH); } },
        { fx: .44, w: 150, h: 90, act: tableAct,
          draw(g, x) { R(g, x - 75, -48, 18, 48, '#161616', WH, 2); R(g, x + 57, -48, 18, 48, '#161616', WH, 2); R(g, x - 60, -60, 120, 9, '#222', WH, 3); R(g, x - 50, -51, 6, 51, '#222', WH, 2); R(g, x + 44, -51, 6, 51, '#222', WH, 2); R(g, x - 10, -70, 20, 10, WH, BK, 2); } },
        { fx: .78, w: 90, h: 100, act: stoveAct,
          draw(g, x, now) {
            R(g, x - 45, -60, 90, 60, HOUSE.kitchen, WH, 3); R(g, x - 45, -66, 90, 6, '#333', WH, 2); C(g, x - 20, -69, 8, null, WH, 2); C(g, x + 20, -69, 8, null, WH, 2);
            R(g, x - 32, -88, 24, 18, '#999', BK, 2);
            if (momHere()) for (let i = 0; i < 3; i++) { const p = (now / 700 + i / 3) % 1; g.globalAlpha = 1 - p; C(g, x - 20 + Math.sin(p * 9 + i) * 5, -92 - p * 34, 3 + p * 3, null, WH, 2); } g.globalAlpha = 1;
          } },
        doorObj(.94, 'bed', '내 방', 1)
      ],
      bed: [
        { fx: .52, w: 68, h: 170, act: windowAct,
          draw(g, x) {
            R(g, x - 34, -170, 68, 70, BK, WH, 4); const sl = slot();
            g.save(); g.beginPath(); g.rect(x - 30, -166, 60, 62); g.clip();
            g.fillStyle = ['#8a8a8a', '#dcdcdc', '#555', '#050505'][sl]; g.fillRect(x - 34, -170, 68, 70);
            if (sl === 3) { C(g, x + 10, -146, 11, WH); C(g, x + 16, -150, 10, '#050505'); g.fillStyle = WH; g.fillRect(x - 20, -158, 2, 2); g.fillRect(x - 6, -128, 2, 2); g.fillRect(x + 22, -124, 2, 2); }
            else C(g, x - 10, sl === 1 ? -148 : -128, 12, WH, BK, 2);
            g.restore(); g.strokeStyle = WH; g.lineWidth = 3; g.beginPath(); g.moveTo(x, -170); g.lineTo(x, -100); g.moveTo(x - 34, -135); g.lineTo(x + 34, -135); g.stroke();
          } },
        doorObj(.06, 'kitchen', '주방', -1),
        { fx: .17, w: 24, h: 112, act: switchAct, draw(g, x) { R(g, x - 9, -112, 18, 28, WH, BK, 2); R(g, x - 4, S.lights ? -108 : -96, 8, 10, BK); } },
        { fx: .34, w: 120, h: 105, act: deskAct,
          draw(g, x, now) { R(g, x - 55, -55, 110, 9, '#222', WH, 3); R(g, x - 48, -46, 6, 46, '#222', WH, 2); R(g, x + 42, -46, 6, 46, '#222', WH, 2); R(g, x - 24, -104, 48, 36, BK, WH, 3); R(g, x - 4, -68, 8, 13, '#333', WH, 2); if (Math.floor(now / 500) % 2) T(g, '> _', x - 14, -86, 12, WH, 'left'); } },
        { fx: BED_FX, w: 170, h: 90, act: lieDown, off: -110,
          draw(g, x, now) {
            R(g, x - 85, -26, 170, 26, HOUSE.wood2, WH, 3); R(g, x + 80, -86, 10, 86, HOUSE.wood2, WH, 3); R(g, x - 82, -40, 162, 14, '#d8d8d8', BK, 2);
            if (!S.lying) { R(g, x + 40, -54, 36, 14, WH, BK, 2); R(g, x - 82, -54, 110, 14, '#bbb', BK, 2); return; }
            R(g, x + 44, -72, 32, 26, WH, BK, 3); R(g, x + 48, -68, 24, 16, BK);
            g.fillStyle = WH;
            if (S.phoneOn && !S.hidden) { g.fillRect(x + 54, -63, 4, 5); g.fillRect(x + 64, -63, 4, 5); } else { g.fillRect(x + 53, -60, 6, 2); g.fillRect(x + 63, -60, 6, 2); }
            R(g, x - 84, -62, 132, 30, HOUSE.sheet, BK, 3);
            g.strokeStyle = '#aaa'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 30, -62); g.lineTo(x - 30, -32); g.moveTo(x + 10, -62); g.lineTo(x + 10, -32); g.stroke();
            if (!S.phoneOn) { const f = (now / 600) % 3; T(g, 'z', x + 60, -90 - f * 8, 12 + f * 3, WH); }
          } }
      ]
    };

    function clock(g, W) {
      const x = W * .5, y = -215, a = ([8, 13, 18, 23][slot()] % 12) / 12 * 6.2832 - 1.5708;
      C(g, x, y, 16, BK, WH, 3); g.strokeStyle = WH; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.moveTo(x, y); g.lineTo(x, y - 13); g.stroke();
    }
    function yardBack(g, W) {
      const x0 = W * .6, w = W * .4 - 10, lit = slot() >= 2;
      R(g, x0, -185, w, 185, HOUSE.wall, WH, 3);
      g.fillStyle = HOUSE.roof; g.strokeStyle = WH; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 14, -185); g.lineTo(x0 + w / 2, -262); g.lineTo(x0 + w + 14, -185); g.closePath(); g.fill(); g.stroke();
      for (const wx of [x0 + 16, x0 + w - 56]) { R(g, wx, -150, 40, 40, lit ? HOUSE.glow : '#503a70', WH, 3); g.strokeStyle = lit ? HOUSE.door : WH; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + 20, -150); g.lineTo(wx + 20, -110); g.moveTo(wx, -130); g.lineTo(wx + 40, -130); g.stroke(); }
      g.strokeStyle = '#777'; g.lineWidth = 2; for (let x = 6; x < W * .58; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -26); g.stroke(); }
      g.beginPath(); g.moveTo(0, -18); g.lineTo(W * .58, -18); g.stroke();
    }
    function phone(g, px) {
      const col = S.dim ? '#bdbdbd' : WH, t = 23 * 60 + 40 + S.fun * 3, hh = Math.floor(t / 60) % 24, mm = t % 60;
      R(g, px - 59, -215, 118, 160, '#050505', col, 4);
      T(g, `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, px - 50, -203, 10, '#aaa', 'left');
      R(g, px + 20, -208, 26, 10, null, col, 1); g.fillStyle = col; g.fillRect(px + 21, -207, 24 * S.batt / 100, 8);
      if (S.wifi && S.post) {
        R(g, px - 52, -190, 104, 92, '#101010', '#666', 1);
        g.font = '11px Mona12, Gulim, monospace';
        wrap(g, S.post.title, 92).slice(0, 5).forEach((ln, i) => T(g, ln, px, -176 + i * 15, 11, col));
        T(g, '♥ ' + S.post.likes, px, -108, 10, '#aaa');
        T(g, '▼ 스크롤', px, -72 + Math.sin(performance.now() / 200) * 2, 10, '#aaa');
      } else { T(g, '!', px, -150, 40, col); T(g, '인터넷', px, -118, 11, col); T(g, '연결 없음', px, -102, 11, col); }
    }

    /* ── 장면 그리기 ── */
    function scene(g, s, now, k, W, fy) {
      const sl = slot(), room = S.room, indoor = room !== 'yard';
      if (!indoor) {
        const SK = [['#201a4c', '#5b4aa3'], ['#3d245d', '#e67aa6'], ['#102a48', '#3c9fb5'], ['#160f2e', '#27164a']][sl];
        const gr = g.createLinearGradient(0, 0, 0, fy); gr.addColorStop(0, SK[0]); gr.addColorStop(1, SK[1]); g.fillStyle = gr; g.fillRect(0, 0, s.w, fy);
        if (sl >= 2) { g.fillStyle = WH; for (const p of stars) { g.globalAlpha = (sl === 3 ? 1 : .45) * (.35 + .6 * Math.abs(Math.sin(now / 700 * p.v + p.x * 20))); g.fillRect(p.x * s.w, p.y * fy * .75, p.s, p.s); } g.globalAlpha = 1; }
        const sx = [.14, .5, .86, .84][sl] * s.w, sy = [.62, .2, .55, .2][sl] * fy;
        if (sl === 3) { C(g, sx, sy, 22, WH); C(g, sx + 10, sy - 6, 19, '#000'); } else C(g, sx, sy, 24, WH, BK, 3);
      } else {
        g.fillStyle = room === 'living' ? '#49306f' : room === 'kitchen' ? '#70405f' : '#354b78'; g.fillRect(0, 0, s.w, fy);
        g.strokeStyle = '#a37ac5'; g.fillStyle = '#523777'; g.lineWidth = 1;
        const u = 28 * k;
        if (room === 'living') for (let x = 0; x < s.w; x += u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, fy); g.stroke(); }
        else if (room === 'kitchen') { for (let y = fy; y > fy - 130 * k; y -= u) { g.beginPath(); g.moveTo(0, y); g.lineTo(s.w, y); g.stroke(); } for (let x = 0; x < s.w; x += u) { g.beginPath(); g.moveTo(x, fy); g.lineTo(x, fy - 130 * k); g.stroke(); } }
        else for (let y = u / 2; y < fy; y += u) for (let x = u / 2; x < s.w; x += u) g.fillRect(x, y, 2, 2);
      }
      g.fillStyle = HOUSE.floor; g.fillRect(0, fy, s.w, s.h - fy); g.fillStyle = '#78d9e8'; g.fillRect(0, fy, s.w, 3);
      g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; for (let x = 0; x < s.w; x += 64 * k) { g.beginPath(); g.moveTo(x + 14 * k, fy + 3); g.lineTo(x, s.h); g.stroke(); }

      g.save(); g.translate(0, fy); g.scale(k, k);
      if (indoor) clock(g, W);
      if (room === 'yard') yardBack(g, W);
      for (const o of OBJ[room]) o.draw(g, o.fx * W, now);
      const mom = { s: 1.18, bun: 1, apron: 1, skin: '#e6e6e6', t: now };
      if (visit.on) bot(g, visit.x, { ...mom, dir: visit.tx > visit.x ? 1 : -1, walk: Math.abs(visit.tx - visit.x) > 2.2, ph: now / 90 });
      else if (momHere() && !S.lying) bot(g, momX(W), { ...mom, dir: S.x < momX(W) ? -1 : 1, eyes: modal ? 'happy' : 'open' });
      if (!S.lying) bot(g, S.x, { dir: S.face, walk: S.target != null || keys.arrowleft || keys.arrowright || keys.a || keys.d, ph: S.ph, t: now, eyes: modal ? 'happy' : 'open' });
      g.restore();

      const dark = room === 'bed' && !S.lights ? (visit.on ? .5 : S.lying ? .86 : .7) : indoor && sl === 3 ? .2 : 0;
      if (dark) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, s.w, s.h); }
      if (room === 'bed' && S.lying && S.phoneOn && !S.hidden) {
        const px = bedX() - 10, cx = px * k, cy = fy - 165 * k;
        g.save(); g.globalCompositeOperation = 'lighter';
        const gl = g.createRadialGradient(cx, cy, 10, cx, cy, 190 * k); gl.addColorStop(0, S.dim ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gl; g.fillRect(0, 0, s.w, s.h); g.restore();
        g.save(); g.translate(0, fy - 30 * k); g.scale(k, k); phone(g, px); g.restore();
      }
      g.font = '13px Mona12, Gulim, monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = WH;
      g.fillText(`${day()}일째 ${SLOT[sl]} · ${NAME[room]} · ♥${S.love} · ${S.money}원 · 폰 ${S.ban ? '압수' : S.batt + '%'}`, 12, fy + 24, s.w - 24);
      if (S.fade > 0) { g.fillStyle = `rgba(0,0,0,${S.fade})`; g.fillRect(0, 0, s.w, s.h); }
    }

    /* ── 갱신 ── */
    const CLAUDE_CHAT = [
      '클로드: 오늘은 무슨 일이든 같이 해보자!',
      '클로드: 마당의 별, 진짜 예쁘지? 하나씩 이름 붙여줄까?',
      '클로드: 내가 먼저 걸을게. 아니, 네가 잡아줘도 좋아!',
      '클로드: 주방에 가면 간식이 있을지도 몰라. 비밀이야.',
      '클로드: 수다 떨다 보니 시간이 엄청 빨리 간다!',
      '클로드: 나 여기저기 눌러보는 거 좋아해. 집 구경하자!',
      '클로드: 혹시 심심하면 나를 살짝 끌어봐. 재밌어!',
      '클로드: 오늘의 목표는? 많이 걷고, 많이 웃기!'
    ];
    function update(now, W) {
      if (!S.lying && !S.busy && !modal && now > nextClaudeTalk) {
        say(pick(CLAUDE_CHAT), 3600);
        nextClaudeTalk = now + rand(5200, 9000);
      }
      if (S.fade !== S.fadeTo) { S.fade += Math.sign(S.fadeTo - S.fade) * .045; if (Math.abs(S.fade - S.fadeTo) < .045) { S.fade = S.fadeTo; const c = S.fadeCb; S.fadeCb = null; if (c) c(); } }
      if (visit.on) { const d = visit.tx - visit.x; if (Math.abs(d) > 2.2) visit.x += Math.sign(d) * 2.2; else if (visit.cb) { const c = visit.cb; visit.cb = null; visit.x = visit.tx; c(); } }
      if (!S.lying && !S.busy && !modal) {
        const dir = ((keys.arrowright || keys.d) ? 1 : 0) - ((keys.arrowleft || keys.a) ? 1 : 0);
        if (dir) { S.target = null; S.pending = null; S.x = clamp(S.x + dir * 2.6, 28, W - 28); S.face = dir; S.ph += .3; }
        else if (S.target != null) {
          const d = S.target - S.x;
          if (Math.abs(d) > 2.6) { S.x += Math.sign(d) * 2.6; S.face = Math.sign(d); S.ph += .3; }
          else { S.x = S.target; S.target = null; const p = S.pending; S.pending = null; if (p) p(); }
        }
      }
      tickPhone(now);
    }

    const view = makeCanvas((g, s, now, tick) => {
      if (!s.w || !s.h) return;
      const { k, W, fy } = geo(s); S.W = W;
      if (tick) update(now, W); else scene(g, s, now, k, W, fy);
    });

    /* ── 입력 ── */
    view.c.addEventListener('pointerdown', e => {
      if (modal || S.busy || S.lying) return;
      const r = view.c.getBoundingClientRect(), { k, fy } = geo(view.size), W = S.W;
      const p = { x: (e.clientX - r.left) / k, y: (e.clientY - r.top - fy) / k };
      const hit = (cx, w, h) => Math.abs(p.x - cx) < w / 2 && p.y > -h && p.y < 12;
      if (Math.abs(p.x - S.x) < 64 && p.y > -155 && p.y < 12) {
        grabbed = true; grabOffset = S.x - p.x; S.target = null; S.pending = null;
        view.c.setPointerCapture(e.pointerId); view.c.style.cursor = 'grabbing';
        say(pick(['클로드: 잡혔다! 어디로 갈까?', '클로드: 이번엔 집 안도 같이 가자!', '클로드: 살살 끌어줘~']), 2200);
        return;
      }
      if (momHere() && hit(momX(W), 56, 150)) return walkTo(momX(W) + (S.x < momX(W) ? -48 : 48), momTalk);
      const list = OBJ[S.room];
      for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (hit(o.fx * W, o.w, o.h)) return walkTo(o.fx * W + (o.off || 0), o.act); }
      if (hit(S.x, 50, 130)) return say(pick(['나는 클로드 미니미야!', '왜 눌러~ 간지러워!', '오늘은 뭐 하고 놀까?', '…졸리다.', '엄마는 어디 계시지?']));
      S.target = clamp(p.x, 28, W - 28); S.pending = null;
    });
    view.c.addEventListener('pointermove', e => {
      if (!grabbed) return;
      const r = view.c.getBoundingClientRect(), { k, fy } = geo(view.size);
      const p = { x: (e.clientX - r.left) / k, y: (e.clientY - r.top - fy) / k };
      S.x = clamp(p.x + grabOffset, 28, S.W - 28); S.face = e.movementX >= 0 ? 1 : -1; S.ph += .3;
    });
    const releaseGrab = () => {
      if (!grabbed) return;
      grabbed = false; view.c.style.cursor = 'grab';
      say(pick(['클로드: 여기 좋다! 잠깐 쉬자.', '클로드: 다음엔 저쪽도 가보자!', '클로드: 같이 걸으니까 집이 더 커 보여.']), 2400);
    };
    view.c.addEventListener('pointerup', releaseGrab); view.c.addEventListener('pointercancel', releaseGrab);
    view.c.style.cursor = 'grab';
    const key = e => { const k = e.key.toLowerCase(); if (!['arrowleft','arrowright','a','d'].includes(k)) return; e.preventDefault(); keys[k] = e.type === 'keydown'; };
    addEventListener('keydown', key); addEventListener('keyup', key);

    refreshTools(); say(HINT.yard); seen.add('yard');
    return () => { view.stop(); clearTimeout(hideT); removeEventListener('keydown', key); removeEventListener('keyup', key); };
  }

  /* ───── 초각성 Base 전투장 ───── */
  function battleRoom() {
    let boss = 180, bossMax = 180, baseHp = 100, fx = '', fxTime = 0;
    let phase = 1, won = false, now = 0, hits = 0, combo = 0, comboClock = 0, ultimateUsed = false, secretUnlocked = false;
    let eventText = '', enemyClock = 1.6, restartBtn, enemyFxTime = 0;
    let techTitle = '', techTitleTime = 0, dialogueText = '', dialogueSpeaker = '', dialogueClock = 0, chatLock = 0, cutinDrop = -230, cutinVelocity = 0, impactFlash = 0;
    let attackMotion = 0, attackDirection = 1, bossHitMotion = 0, screenKick = 0, skillTraveling = false;
    const sparks = [], motionTrails = [];
    const bgm = new Audio('devroom-bgm.mp3'); bgm.loop = true; bgm.volume = .22;
    const startBgm = () => { if (bgm.paused) bgm.play().catch(() => {}); };
    let playerX = 230, playerY = 320, playerVX = 0, jumpVelocity = 0, grounded = true, jumpRequest = false;
    let keyState = Object.create(null);
    const emitImpact = (x, y, count = 12, power = 1) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, v = (1.4 + Math.random() * 4.2) * power;
        sparks.push({ x, y, px:x, py:y, vx:Math.cos(a)*v, vy:Math.sin(a)*v-1.2, life:.25+Math.random()*.45, max:.7, size:1+Math.random()*2.4 });
      }
    };
    const battleLines = [
      ['BASE', '지면을 딛고, 한 걸음씩 간다.'],
      ['상대', '네 발의 리듬을 읽고 있다.'],
      ['BASE', '분노가 아니다. 결심이다.'],
      ['상대', '공격 전에 어깨가 먼저 움직이는군.'],
      ['BASE', '끝까지 밀어붙인다.'],
      ['상대', '좋아. 그럼 다음 수를 보여 줘.']
    ];

    const ui = el('div', 'dr-ui'), info = el('p'), hint = el('p');
    const chatRow = el('div', 'dr-row');
    const chatInput = el('input'); chatInput.type='text'; chatInput.placeholder='전투 중 한마디를 입력…'; chatInput.maxLength=80;
    chatInput.style.cssText='width:min(360px,68vw);padding:10px 12px;background:#100d1f;color:#fff;border:1px solid #6d657c;font:14px Mona12, Gulim, sans-serif;outline:none;';
    const chatSend = btn('말 걸기', () => respondToPlayer());
    chatRow.append(chatInput, chatSend); ui.append(info, hint, chatRow); stage.append(ui);
    info.style.cssText='font-size:17px;color:#f5eee9;text-shadow:0 1px 8px #000;';
    hint.style.cssText='font-size:12px;color:#c8c0c4;';

    function paint() {
      const phaseText = phase === 1 ? '1페이즈 · 푸른 상대' : '2페이즈 · 검정 각성';
      info.textContent = won ? '전투 종료 · 상대를 완전히 쓰러뜨렸다.' : `상대 HP ${Math.max(0,Math.ceil(boss))}/${bossMax} · BASE HP ${Math.max(0,Math.ceil(baseHp))} · ${phaseText} · 타격 ${hits} · COMBO ${combo}`;
      hint.textContent = won ? '다시 시작하면 처음부터 재대결할 수 있어.' : `A/D 또는 방향키로 BASE 직접 이동 · W/↑ 점프 · 기술 사용 중 본체도 상대까지 이동 · 1·2·3·4 · Q${secretUnlocked?' · 5':''}`;
    }
    function say(speaker, text, seconds=2.2) { dialogueSpeaker=speaker; dialogueText=text; dialogueClock=seconds; }
    function respondToPlayer() {
      startBgm();
      const text = chatInput.value.trim(); if (!text || won) return;
      chatInput.value='';
      const lower=text.toLowerCase();
      let answer = lower.includes('누구') ? '나는 네 움직임을 기록하는 전투 분석체다.'
        : lower.includes('무서') || lower.includes('죽') ? '공포 반응 확인. 하지만 네 발은 아직 멈추지 않았군.'
        : lower.includes('검') || lower.includes('칼') ? '검의 궤적을 보겠다. 손목보다 몸이 먼저 움직이는군.'
        : lower.includes('안녕') || lower.includes('뭐') ? '발화 의도는 확인했다. 대화하면서도 공격할 수 있나?' 
        : text.length > 12 ? '긴 문장으로 시간을 벌고 있군. 호흡이 조금 흐트러졌다.'
        : '그 말의 의미보다 다음 움직임이 더 중요하다.';
      chatLock=4.2; say('상대', answer, 4.2); eventText='상대가 입력을 분석했다'; paint(); chatInput.focus();
    }
    chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); respondToPlayer(); } });

    const names={slash:'화염 베기',burst:'연소 파동',rain:'불꽃 연쇄',wallZigzag:'벽면 삼연쇄',rush:'섬광 직선돌파',radial10:'전방위 십연격',chain20:'종극 단절참',overdrive1020:'극점 천쇄'};
    const words={slash:'검 끝으로 길을 연다.',burst:'발밑에서부터 무너뜨린다.',rain:'끝까지 밀어붙인다.',wallZigzag:'벽을 딛고 세 번 꺾어 베어낸다.',rush:'한 줄로 관통해 지나간다.',radial10:'0.3초, 사방을 열 번 벤다.',chain20:'궁극의 한 줄로 전장을 끊는다.',overdrive1020:'찰나에 천 개의 궤적을 겹친다.'};
    const attack = kind => {
      startBgm();
      if (won || baseHp <= 0) return;
      if (phase === 1 && ['dash2','chain10','chain20','overdrive1020'].includes(kind)) return; if (kind==='overdrive1020' && !secretUnlocked) return;
      const damage = kind==='slash'?18:kind==='burst'?24:kind==='rain'?21:kind==='wallZigzag'?48:kind==='rush'?36:kind==='radial10'?48:kind==='chain20'?54:78;
      const bx=720+Math.sin(now*.8)*16, by=320;
      boss=Math.max(0,boss-damage); if (kind==='wallZigzag') { emitImpact(bx-80,by-24,8,1.05); emitImpact(bx-20,by-38,8,1.15); emitImpact(bx,by-24,10,1.25); } else emitImpact(bx,by-24,kind==='overdrive1020'?42:9,kind==='overdrive1020'?1.8:1.1);
      attackDirection=Math.sign(bx-playerX)||1; skillTraveling=(kind==='wallZigzag'||kind==='rush'||kind==='overdrive1020'); attackMotion=kind==='overdrive1020'?.2:kind==='wallZigzag'?.78:kind==='rush'?.48:kind==='radial10'?.22:kind==='chain20'?.34:.26; bossHitMotion=kind==='overdrive1020'?.55:kind==='wallZigzag'?.38:kind==='radial10'?.3:.22; screenKick=kind==='overdrive1020'?.38:kind==='wallZigzag'?.2:kind==='radial10'?.14:.1;
      for(let i=0;i<(kind==='wallZigzag'?12:kind==='radial10'?10:6);i++) motionTrails.push({x:playerX,y:playerY,life:.24+i*.012,alpha:.42-i*.012,scale:1+i*.035});
      if (kind==='chain20' && phase===2) { ultimateUsed=true; } fx=kind; fxTime=kind==='slash'?.58:kind==='burst'?1.05:kind==='rain'?1.2:kind==='wallZigzag'?.78:kind==='rush'?.48:kind==='radial10'?.3:kind==='overdrive1020'?0.2:1.45;
      hits++; combo++; comboClock=2.1; techTitle=names[kind]||'일격'; techTitleTime=1.8; cutinDrop=-230; cutinVelocity=0; impactFlash=.18; say('BASE',words[kind]||'간다.',2.1); eventText=combo>1?`${combo}연속 입력`:'검격 명중'; paint();
      if (boss<=0) {
        if (phase===1) { phase=2; boss=240; bossMax=240; fx='blackAwaken'; fxTime=1.5; techTitle='검정 각성'; techTitleTime=2.1; cutinDrop=-260; cutinVelocity=0; impactFlash=.28; say('상대','1차 신체 한계 해제. 이제 검정 각성으로 전환한다.',3.4); eventText='상대 2페이즈 진입'; enemyClock=1.1; }
        else { won=true; fx='finish'; fxTime=1.4; techTitle='전투 종료'; techTitleTime=1.4; say('상대','분석 결과를 갱신한다. 이번 승부는 네가 가져갔다.',3.5); eventText='완전 격파'; restartBtn.hidden=false; }
        paint();
      }
    };
    const resetBattle = () => { startBgm(); boss=180; bossMax=180; baseHp=100; phase=1; won=false; fx=''; fxTime=0; enemyFxTime=0; hits=0; combo=0; comboClock=0; enemyClock=1.6; chatLock=0; playerX=230; playerY=320; playerVX=0; jumpVelocity=0; grounded=true; jumpRequest=false; cutinDrop=-230; cutinVelocity=0; impactFlash=0; attackMotion=0; bossHitMotion=0; screenKick=0; sparks.length=0; motionTrails.length=0; skillTraveling=false; secretBtn.hidden=true; restartBtn.hidden=true; say('상대','전투를 다시 시작한다.',1.8); paint(); };
    const awaken = () => { startBgm(); if (won) return; if (phase===2) { if (!secretUnlocked) { secretUnlocked=true; secretBtn.hidden=false; techTitle='비밀 기술 해금'; techTitleTime=2.1; cutinDrop=-260; cutinVelocity=0; say('BASE','각성 완료. 새로운 기술 5번, 극점 천쇄가 열렸다.',3); eventText='비밀 기술 해금'; paint(); } return; } phase=2; boss=240; bossMax=240; secretUnlocked=true; secretBtn.hidden=false; fx='blackAwaken'; fxTime=1.5; techTitle='검정 각성'; techTitleTime=2.1; cutinDrop=-260; cutinVelocity=0; impactFlash=.28; say('BASE','검정 각성. 새로운 기술 5번, 극점 천쇄가 열렸다.',3); eventText='검정 각성 · 5번 해금'; paint(); };

    restartBtn=btn('다시 시작 ↻',resetBattle); restartBtn.hidden=true;
    const secretBtn=btn('극점 천쇄 5',()=>attack('overdrive1020')); secretBtn.hidden=true; tools.append(restartBtn, btn('벽면 삼연쇄 1',()=>attack('wallZigzag')), btn('섬광 직선돌파 2',()=>attack('rush')), btn('전방위 십연격 3',()=>attack('radial10')), btn('종극 단절참 4',()=>attack('chain20')), btn('검정 각성 Q',awaken), secretBtn);
    const key=e=>{ if(e.target===chatInput||e.target?.tagName==='TEXTAREA') return; const k=e.key.toLowerCase(); if(e.type==='keydown') startBgm(); if(k==='r'&&e.type==='keydown'&&!e.repeat){e.preventDefault();resetBattle();return;} if(['a','d','arrowleft','arrowright','w','arrowup'].includes(k)){e.preventDefault();keyState[k]=e.type==='keydown';if(e.type==='keydown'&&!e.repeat&&(k==='w'||k==='arrowup'))jumpRequest=true;return;} if(!['1','2','3','4','5','q'].includes(k))return; e.preventDefault(); if(e.type==='keydown'&&!e.repeat) ({'1':()=>attack('wallZigzag'),'2':()=>attack('rush'),'3':()=>attack('radial10'),'4':()=>attack('chain20'),'5':()=>attack('overdrive1020'),q:awaken}[k])(); };
    addEventListener('keydown',key); addEventListener('keyup',key); paint();

    const view=makeCanvas((g,s,t,tick)=>{
      if(tick){
        now+=1/60;
        for(let i=sparks.length-1;i>=0;i--){const q=sparks[i];q.px=q.x;q.py=q.y;q.x+=q.vx;q.y+=q.vy;q.vx*=.965;q.vy=q.vy*.965+.12;q.life-=1/60;if(q.life<=0)sparks.splice(i,1);}
        enemyClock-=1/60;
        if(!won&&baseHp>0&&enemyClock<=0&&chatLock<=0){baseHp=Math.max(0,baseHp-(phase===2?10:6));enemyClock=phase===2?1.15:1.7;enemyFxTime=.45;emitImpact(playerX,playerY-18,10,.75);say('상대',phase===2?'검정 각성 상태에서 반응 속도 상승.':'네 이동 간격을 확인했다. 다음 타격은 발을 노린다.',1.8);eventText='상대 분석 반격';if(baseHp<=0){say('상대','지면을 내주면 전투도 끝난다.',2);eventText='BASE DOWN';restartBtn.hidden=false;}paint();}
        fxTime=Math.max(0,fxTime-1/60);impactFlash=Math.max(0,impactFlash-1/60);attackMotion=Math.max(0,attackMotion-1/60);if(skillTraveling&&attackMotion<=0){playerX=clamp(720+Math.sin(now*.8)*16,90,870);skillTraveling=false;}bossHitMotion=Math.max(0,bossHitMotion-1/60);screenKick=Math.max(0,screenKick-1/60);for(let i=motionTrails.length-1;i>=0;i--){motionTrails[i].life-=1/60;if(motionTrails[i].life<=0)motionTrails.splice(i,1);}if(techTitleTime>0){cutinVelocity+=(0-cutinDrop)*.16;cutinVelocity*=.68;cutinDrop+=cutinVelocity;if(cutinDrop>0){cutinDrop=0;impactFlash=Math.max(impactFlash,.08);}}else{cutinDrop=-230;cutinVelocity=0;}chatLock=Math.max(0,chatLock-1/60);enemyFxTime=Math.max(0,enemyFxTime-1/60);techTitleTime=Math.max(0,techTitleTime-1/60);dialogueClock=Math.max(0,dialogueClock-1/60);comboClock=Math.max(0,comboClock-1/60);if(!comboClock)combo=0;
        const dir=((keyState.d||keyState.arrowright)?1:0)-((keyState.a||keyState.arrowleft)?1:0);const maxSpeed=phase===2?5.6:4.8;playerVX+=(dir*maxSpeed-playerVX)*.2;if(!dir)playerVX*=.78;playerX+=playerVX;if(jumpRequest&&grounded){jumpVelocity=-10.2;grounded=false;}jumpRequest=false;jumpVelocity+=.46;playerY+=jumpVelocity;if(playerY>=320){playerY=320;jumpVelocity=0;grounded=true;}playerX=clamp(playerX,90,870);
      }
      g.fillStyle='#08070d';g.fillRect(0,0,s.w,s.h);const sx=s.w/960,sy=s.h/420;const W=960,H=420;g.save();g.scale(sx,sy);g.translate(W/2,H/2);g.translate(-W/2,-H/2);if(screenKick>0)g.translate(Math.sin(now*85)*screenKick*8,Math.cos(now*70)*screenKick*3);
      if(impactFlash>0){g.fillStyle=`rgba(255,244,210,${impactFlash*.32})`;g.fillRect(0,0,s.w,s.h);}const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,phase===2?'#17151b':'#0f1522');bg.addColorStop(1,phase===2?'#050505':'#121d31');g.fillStyle=bg;g.fillRect(0,0,W,H);
      for(let i=0;i<16;i++){g.fillStyle=phase===2?'#aaa6a522':'#a9d6e833';g.fillRect((i*91+now*12)%W,28+(i*43)%270,2,2);}g.fillStyle='#0b0d14';g.fillRect(0,345,W,75);g.strokeStyle=phase===2?'#827d83':'#6686a8';g.lineWidth=2;g.strokeRect(18,18,W-36,H-36);g.strokeStyle='#3b4654';g.lineWidth=1;for(let x=0;x<W;x+=48){g.beginPath();g.moveTo(x,345);g.lineTo(x+22,420);g.stroke();}
      const hitJolt=bossHitMotion>0?Math.sin(now*92)*bossHitMotion*11:0;const bx=720+Math.sin(now*.8)*16+hitJolt,by=320;const attackDuration=fx==='overdrive1020'?.2:fx==='wallZigzag'?.78:fx==='rush'?.48:.42;const attackProgress=attackMotion>0?clamp(1-attackMotion/attackDuration,0,1):0;const attackActive=attackMotion>0;let baseX=playerX,baseY=playerY;const wallPoint=t=>{const points=[[playerX,playerY],[playerX+attackDirection*165,playerY-150],[playerX+attackDirection*42,playerY-42],[bx,by]];const z=clamp(t,0,1)*3,i=Math.min(2,Math.floor(z)),u=i===2?1:z-i;const a=points[i],b=points[i+1];return{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u};};if(attackActive&&fx==='wallZigzag'){const q=wallPoint(attackProgress);baseX=clamp(q.x,90,870);baseY=q.y;}else if(attackActive&&(fx==='rush'||fx==='overdrive1020')){baseX=clamp(playerX+(bx-playerX)*attackProgress,90,870);baseY=playerY;}
      // 체력 UI: 작은 카드형 바, 화면에 덜 겹치도록 상단 양끝 배치
      g.fillStyle='#15171d';g.fillRect(40,34,270,30);g.strokeStyle='#aaa6a6';g.strokeRect(40,34,270,30);g.fillStyle=phase===2?'#d9d9d9':'#4b9fe1';g.fillRect(45,39,260*(boss/bossMax),20);g.fillStyle='#f4f0ed';g.font='700 15px Mona12, Gulim, sans-serif';g.fillText(`상대 · ${phase===2?'검정 각성':'푸른 상대'}`,40,82);
      g.fillStyle='#15171d';g.fillRect(650,34,270,30);g.strokeStyle='#aaa6a6';g.strokeRect(650,34,270,30);g.fillStyle='#d66a65';g.fillRect(655,39,260*(baseHp/100),20);g.fillStyle='#f4f0ed';g.fillText('BASE',650,82);
      // 바닥에 붙은 얼굴 없는 상대
      g.fillStyle=phase===2?'#151515':'#246cb4';g.shadowColor=phase===2?'#777':'#69b8ff';g.shadowBlur=phase===2?5:8;g.fillRect(bx-24,by-23,48,46);g.shadowBlur=0;g.fillStyle='#0009';g.beginPath();g.ellipse(bx,346,27,4,0,0,Math.PI*2);g.fill();
      // 돌진 잔상: 본체보다 낮은 대비로만 남겨 움직임을 읽기 쉽게 한다.
      for(let i=0;i<motionTrails.length;i++){const q=motionTrails[i],fade=Math.max(0,q.life/.4);g.globalAlpha=q.alpha*fade;g.fillStyle=phase===2?'#777':'#b8b8b8';g.fillRect(baseX-attackDirection*(i+1)*9-12,baseY-26,24,24);g.globalAlpha=1;}
      // Base 본체: 공중에 뜨지 않는 작은 얼굴 없는 전투체
      g.fillStyle='#0009';g.beginPath();const lift=Math.max(0,320-baseY);g.ellipse(baseX,346,Math.max(7,18-lift*.05),Math.max(1.2,3-lift*.01),0,0,Math.PI*2);g.fill();g.save();g.translate(baseX,baseY-14);const squash=grounded?1:clamp(1+Math.abs(jumpVelocity)*.01,.95,1.08);g.scale(1/squash,squash);g.fillStyle=phase===2?'#050505':'#e5e2df';g.strokeStyle=phase===2?'#d0d0d0':'#39353a';g.lineWidth=2;g.fillRect(-14,-14,28,28);g.strokeRect(-14,-14,28,28);g.restore();
      // 칼: SVG 없이 Canvas 2D 경로로 그린 카타나와 활화 불꽃 텍스처
      g.save();g.translate(baseX,baseY-9);g.lineCap='round';g.lineJoin='round';
      // 손잡이와 츠바
      g.strokeStyle='#090a0d';g.lineWidth=9;g.beginPath();g.moveTo(-7,3);g.lineTo(9,12);g.stroke();
      g.strokeStyle='#e5e7eb';g.lineWidth=2;g.beginPath();g.moveTo(-8,0);g.lineTo(8,10);g.stroke();
      g.strokeStyle='#20242b';g.lineWidth=4;g.beginPath();g.arc(5,9,8,0,Math.PI*2);g.stroke();
      for(let i=0;i<5;i++){g.strokeStyle=i%2?'#f0f2f4':'#555d68';g.lineWidth=2;g.beginPath();g.moveTo(-4+i*3,1+i*2);g.lineTo(5+i*3,7+i*2);g.stroke();}
      // 칼날의 입체 그라데이션과 완전한 외곽 경로
      const steel=g.createLinearGradient(8,0,78,0);steel.addColorStop(0,'#525b68');steel.addColorStop(.22,'#f4f6f7');steel.addColorStop(.48,'#9ea7b3');steel.addColorStop(.7,'#ffffff');steel.addColorStop(1,'#59616d');
      g.shadowColor='#ff5a1f';g.shadowBlur=12;g.fillStyle=steel;g.strokeStyle='#11151b';g.lineWidth=3;g.beginPath();g.moveTo(10,8);g.lineTo(64,1);g.quadraticCurveTo(75,0,82,-5);g.quadraticCurveTo(75,8,64,12);g.lineTo(12,14);g.closePath();g.fill();g.stroke();g.shadowBlur=0;
      // 칼등과 날
      g.strokeStyle='#ffffff';g.lineWidth=1.4;g.beginPath();g.moveTo(14,9);g.quadraticCurveTo(43,5,76,-3);g.stroke();g.strokeStyle='#59616c';g.beginPath();g.moveTo(15,13);g.quadraticCurveTo(45,10,68,8);g.stroke();
      // 칼날 전체를 감싸며 위로 솟는 여러 겹의 불꽃
      g.globalCompositeOperation='lighter';for(let i=0;i<13;i++){const x=15+i*4.8,flame=18+Math.abs(Math.sin(now*13+i*1.7))*18+((i*7)%9),lean=Math.sin(now*10+i)*5;const grad=g.createLinearGradient(x,10,x+flame,10);grad.addColorStop(0,'#fff3a1');grad.addColorStop(.28,'#ffb21f');grad.addColorStop(.72,'#ff4b16');grad.addColorStop(1,'#a71912');g.fillStyle=grad;g.beginPath();g.moveTo(x-4,9);g.quadraticCurveTo(x+flame*.35,2+lean,x+flame,5+lean);g.quadraticCurveTo(x+flame*.68,12-lean,x+3,15);g.closePath();g.fill();}
      g.strokeStyle='#fff7c7';g.lineWidth=2;for(let i=0;i<8;i++){const x=18+i*7,wig=Math.sin(now*17+i)*5;g.beginPath();g.moveTo(x,12);g.quadraticCurveTo(x+12+wig,4+wig,x+28+Math.sin(now*11+i)*7,7-(i%3)*3);g.stroke();}
      g.globalCompositeOperation='source-over';g.restore();
      g.save();g.translate(baseX,baseY-7);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#111217';g.lineWidth=8;g.beginPath();g.moveTo(-5,2);g.lineTo(5,7);g.stroke();g.strokeStyle='#d8dbe0';g.lineWidth=2;g.beginPath();g.moveTo(7,8);g.quadraticCurveTo(30,18,58,11);g.quadraticCurveTo(38,23,9,12);g.closePath();g.fillStyle='#aeb4bd';g.fill();g.stroke();g.strokeStyle='#202127';g.lineWidth=3;g.beginPath();g.arc(5,7,7,0,Math.PI*2);g.stroke();g.strokeStyle='#b9bdc4';g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-5+i*3,0+i*2);g.lineTo(3+i*3,5+i*2);g.stroke();}g.fillStyle='#f4c36b';g.beginPath();g.moveTo(58,11);g.quadraticCurveTo(67,2,64,-8);g.quadraticCurveTo(74,4,67,15);g.quadraticCurveTo(63,21,58,11);g.fill();g.fillStyle='#fff5c8';g.beginPath();g.arc(64,11,2.4,0,Math.PI*2);g.fill();g.save();g.globalCompositeOperation='lighter';g.strokeStyle='#ff9f45';g.lineWidth=2;g.beginPath();g.moveTo(20,14);g.quadraticCurveTo(28,4+Math.sin(now*18)*3,34,14);g.moveTo(34,16);g.quadraticCurveTo(42,5+Math.cos(now*16)*3,48,14);g.stroke();g.strokeStyle='#fff0ae';g.lineWidth=1;g.beginPath();g.moveTo(28,16);g.quadraticCurveTo(34,9+Math.sin(now*22)*2,39,16);g.stroke();g.restore();g.restore();
      // 검격 이펙트는 검의 궤적에만 한정
      if(fxTime>0){const a=Math.min(1,fxTime*2),p=1-fxTime;g.save();g.globalCompositeOperation='lighter';g.lineCap='round';if(['slash','finish'].includes(fx)){g.strokeStyle=`rgba(255,190,102,${a*.9})`;g.lineWidth=4;g.beginPath();g.arc(baseX+42,baseY-4,72+p*90,-2.2,-.45);g.stroke();g.strokeStyle=`rgba(255,245,205,${a})`;g.lineWidth=1.5;g.beginPath();g.arc(baseX+42,baseY-4,72+p*90,-2.2,-.45);g.stroke();}else if(fx==='blackAwaken'){g.strokeStyle=`rgba(235,235,235,${a*.7})`;g.lineWidth=2;g.beginPath();g.arc(bx,by-24,40+(1-a)*90,0,Math.PI*2);g.stroke();}else if(fx==='overdrive1020'){const fireA=Math.min(1,fxTime*5);g.lineCap='round';g.strokeStyle=`rgba(255,70,18,${fireA*.95})`;g.lineWidth=9;g.beginPath();g.moveTo(baseX,baseY-8);g.lineTo(bx,by-22);g.stroke();g.strokeStyle=`rgba(255,180,35,${fireA})`;g.lineWidth=4;g.beginPath();g.moveTo(baseX,baseY-12);g.lineTo(bx,by-24);g.stroke();const count=1020;for(let i=0;i<count;i++){const q=i/(count-1),ix=baseX+(bx-baseX)*q,spread=10+Math.sin(q*38+now*46)*18,iy=baseY-12+(by-baseY+12)*q+spread*Math.sin(i*.37+now*70);g.globalAlpha=fireA*(.16+.28*Math.sin(i*.17+now*80)**2);g.strokeStyle=i%3===0?'#fff3b0':i%3===1?'#ff8a24':'#f33b16';g.lineWidth=i%11===0?2.8:1;g.beginPath();g.moveTo(ix-18*attackDirection,iy-12);g.lineTo(ix+26*attackDirection,iy+7);g.stroke();}g.globalAlpha=fireA;for(let i=0;i<18;i++){const q=(i/18+now*3)%1,ix=bx+(Math.sin(i*4.7+now*30)*34),iy=by-24+Math.cos(i*3.1+now*24)*28;g.strokeStyle=i%2?'#ff5b18':'#ffd45c';g.lineWidth=2+(i%3);g.beginPath();g.moveTo(ix,iy);g.lineTo(ix+Math.sin(now*40+i)*24,iy-28-(i%4)*8);g.stroke();}g.globalAlpha=1;}else if(fx==='rush'){g.strokeStyle=`rgba(255,232,170,${a*.95})`;g.lineWidth=7;g.beginPath();g.moveTo(baseX,baseY-12);g.lineTo(bx,by-21);g.stroke();g.strokeStyle=`rgba(255,255,235,${a})`;g.lineWidth=2;g.beginPath();g.moveTo(baseX,baseY-16);g.lineTo(bx,by-25);g.stroke();for(let i=0;i<5;i++){g.globalAlpha=a*(1-i*.14);g.lineWidth=2+i;g.beginPath();g.moveTo(baseX-attackDirection*i*18,baseY-15-i*2);g.lineTo(bx-attackDirection*(i+1)*30,by-21);g.stroke();}g.globalAlpha=1;}else if(fx==='radial10'){g.strokeStyle=`rgba(255,226,157,${a*.9})`;g.lineWidth=3;for(let i=0;i<10;i++){const ang=i*Math.PI*2/10+now*2.8,len=150+(i%2)*44;g.beginPath();g.moveTo(bx+Math.cos(ang)*24,by-20+Math.sin(ang)*24);g.lineTo(bx+Math.cos(ang)*len,by-20+Math.sin(ang)*len);g.stroke();g.beginPath();g.arc(bx+Math.cos(ang)*len,by-20+Math.sin(ang)*len,7,0,Math.PI*2);g.stroke();}}else if(fx==='wallZigzag'){g.strokeStyle=`rgba(255,218,145,${a*.98})`;g.lineWidth=5;g.beginPath();const p0=wallPoint(0),p1=wallPoint(.333),p2=wallPoint(.666),p3=wallPoint(1);g.moveTo(p0.x,p0.y-10);g.lineTo(p1.x,p1.y-10);g.lineTo(p2.x,p2.y-10);g.lineTo(p3.x,p3.y-20);g.stroke();g.strokeStyle=`rgba(255,250,220,${a})`;g.lineWidth=1.5;g.stroke();}else{const requested=fx==='chain20'?20:fx==='overdrive1020'?1020:6;g.strokeStyle=`rgba(255,192,110,${a*.7})`;g.lineWidth=3;g.beginPath();for(let i=0;i<=requested;i++){const q=i/requested,x=baseX+(bx-baseX)*q,y=baseY-10+(by-baseY+10)*q+Math.sin(q*Math.PI*requested+now*18)*18;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}g.restore();}
      if(enemyFxTime>0){const a=Math.min(1,enemyFxTime*3);g.strokeStyle=`rgba(220,220,220,${a*.8})`;g.lineWidth=3;g.beginPath();g.moveTo(bx-18,by-24);g.lineTo(baseX+10,baseY-5);g.stroke();}
      for(const q of sparks){const fade=Math.max(0,q.life/q.max);g.strokeStyle=`rgba(255,${145+Math.floor(fade*80)},${90+Math.floor(fade*80)},${fade})`;g.lineWidth=q.size;g.beginPath();g.moveTo(q.px,q.py);g.lineTo(q.x,q.y);g.stroke();}
      if(dialogueClock>0){const speakerX=dialogueSpeaker==='BASE'?baseX:bx,speakerY=dialogueSpeaker==='BASE'?baseY-86:by-76,w=Math.min(330,Math.max(190,dialogueText.length*12+48)),x=clamp(speakerX,w/2+8,W-w/2-8),y=clamp(speakerY,105,H-72);g.fillStyle='#111216ee';g.strokeStyle='#d7d2cc';g.lineWidth=1.5;g.fillRect(x-w/2,y-20,w,32);g.strokeRect(x-w/2,y-20,w,32);g.fillStyle='#f4f0ea';g.font='700 13px Mona12, Gulim, sans-serif';g.textAlign='center';g.fillText(`${dialogueSpeaker} · ${dialogueText}`,x,y-4,w-16);}
      if(eventText&&comboClock>0){g.fillStyle='#d8d2cb';g.font='700 14px Mona12, Gulim, sans-serif';g.textAlign='center';g.fillText(eventText,480,102);}
      // 대각선 두 줄 컷인: 네모 Base가 아니라 검을 든 실제 전투 포즈
      if(techTitleTime>0){const a=Math.min(1,techTitleTime*3);g.save();g.translate(0,cutinDrop);g.globalAlpha=a;g.strokeStyle='#dad6d0';g.lineWidth=2;g.beginPath();g.moveTo(-60,H+70);g.lineTo(W+70,-70);g.moveTo(-60,H+108);g.lineTo(W+70,-32);g.stroke();g.save();g.translate(350,214);g.fillStyle=phase===2?'#050505':'#e7e4e0';g.fillRect(-16,-27,32,32);g.strokeStyle='#ddd6cd';g.strokeRect(-16,-27,32,32);g.strokeStyle='#17181c';g.lineWidth=7;g.beginPath();g.moveTo(-3,6);g.lineTo(57,35);g.stroke();g.strokeStyle='#c8cbd0';g.lineWidth=2;g.beginPath();g.moveTo(5,10);g.quadraticCurveTo(31,20,62,13);g.stroke();g.fillStyle='#f2bd62';g.beginPath();g.arc(63,13,7,0,Math.PI*2);g.fill();g.restore();g.fillStyle='#f2eee8';g.shadowColor='#000';g.shadowBlur=8;g.font='700 13px Mona12, Gulim, sans-serif';g.textAlign='left';g.fillText('베이스 / 검',405,205);g.font='700 25px Mona12, Gulim, sans-serif';g.fillText(techTitle,405,235);g.restore();}
      g.restore();
    });
    return()=>{view.stop();bgm.pause();bgm.currentTime=0;removeEventListener('keydown',key);removeEventListener('keyup',key);};
  }

  // 별똥별 방은 이전 버전에서 제거된 미완성 함수였으므로, 현재 독립판에서는
  // 반응속도 방을 연결해 탭 초기화가 중단되지 않도록 한다.
  const dodgeRoom = reaction;
  const rooms = [['pet', '🤖 미니미랑 놀기', () => petRoom(false)], ['twins', '♊ 쌍둥이 놀이터', () => petRoom(true)], ['house', '⌂ 클로드네 집', house], ['battle', '⚔️ 베이스 전투장', battleRoom], ['dodge', '☄️ 별똥별 피하기', dodgeRoom], ['whack', '🐛 버그 잡기', whack], ['memory', '🃏 짝맞추기', memory], ['react', '⚡ 반응속도', reaction]];

  function stopRoom() { if (cleanup) cleanup(); cleanup = null; }
  function show(id) {
    stopRoom(); current = id; stage.replaceChildren(); tools.replaceChildren();
    dlg.classList.remove('mono');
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
    open() {
      // 스크립트를 head에서 동기 로드한 경우에도 body가 생긴 뒤 자동으로 연다.
      if (!document.body) {
        document.addEventListener('DOMContentLoaded', () => window.DevRoom.open(), { once: true });
        return;
      }
      if (!dlg) build(); if (dlg.open) return; dlg.showModal(); show(current);
    },
    close() { if (dlg?.open) dlg.close(); }
  };
})();
