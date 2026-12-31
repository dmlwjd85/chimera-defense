import {
  team,
  startRun,
  begin,
  choices,
  pickReward,
  dayOf,
  step,
  settle,
  tapUnit,
  brace,
  counterWindow,
  cooldown,
  fixedStep,
  incoming,
  seconds,
  relics,
  relation,
} from './rules.js';
import { escortIds, focus } from './skirmish.js';
import { ExpeditionArt, ink } from './art.js';
import './ui.css';

const names = Object.keys(team);
const portrait = (id) =>
  `<canvas class="portrait" width="240" height="190" data-art="${id}" aria-hidden="true"></canvas>`;
const btn = (id, label, tone = '') =>
  `<button type="button" data-act="${id}" class="${tone}">${label}</button>`;
const pad = (n) => String(n).padStart(2, '0');
const number = (n) => Number(n || 0).toLocaleString('ko-KR');

const tip = { 방패: '도발 · 피해 −65%', 치료: '모두 회복', 공격: '강한 일격' };
const actionLabel = (u) => u.roles.map((r) => tip[r]).join(' · ');
const actorName = (k) => team[k][0];

// No external HTML or player-supplied text is rendered. The adapters provide
// only aggregate scores, an optional leaderboard and their own persistence.
export function mountExpedition(platform) {
  const root = document.createElement('div');
  root.className = 'ex-world';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', '키메라 디펜스 3분 원정대');
  const background = (file) =>
    'url("' + new URL('assets/hanta/' + file + '.webp', document.baseURI).href + '")';
  root.style.setProperty('--land', background('bg-forest-1'));
  root.style.setProperty('--boss', background('bg-stage-13'));
  document.body.append(root);
  const heard = new WeakSet();
  const art = new ExpeditionArt(),
    events = new AbortController(),
    opts = { signal: events.signal };
  let selected = ['dog', 'fox', 'rabbit'],
    state = null,
    paused = false,
    busy = false,
    turn = false,
    serial = 0;
  let record = platform.record || {},
    ticket = 0,
    lastTime = 0,
    remainder = 0,
    lastPose = 0,
    blocked = false;
  const one = (selector) => root.querySelector(selector);
  const label = (id, t) => {
    const el = one(id);
    if (el && el.textContent !== t) el.textContent = t;
  };
  const sound = (name) => platform.sound?.(name);
  const render = (view, html) => {
    root.dataset.view = view;
    root.dataset.boss = String(state?.round === 5);
    root.innerHTML = '<section class="ex-box">' + html + '</section>';
    lastPose = 0;
    root.scrollTop = 0;
  };
  const crest = () => (record.total >= 30 ? '보랏빛' : record.total >= 10 ? '금빛' : '');
  const emblem = () =>
    crest()
      ? '<span class="crest" data-tier="' +
        crest() +
        '" aria-label="' +
        crest() +
        ' 원정 문장">' +
        (record.total >= 30 ? '✵' : '✪') +
        '</span>'
      : '✦';
  const top = (title, subtitle = '', action = 'home') => `<header>
    ${btn(action, action === 'pause' ? 'Ⅱ 멈춤' : action === 'resume' ? '계속' : action === 'lobby' ? '뒤로' : '나가기', 'mini')}
    <div class="caption"><strong>${title}</strong>${subtitle ? '<small>' + subtitle + '</small>' : ''}</div>
    <b class="tally">${state ? number(state.score) + '점' : emblem() + ' ' + number(record.total)}</b></header>`;
  function endTurn() {
    if (turn) {
      turn = false;
      platform.end?.();
    }
  }
  function close() {
    if (events.signal.aborted) return;
    if (state?.clears) endTurn();
    events.abort();
    art.destroy();
    cancelAnimationFrame(ticket);
    root.remove();
    platform.close();
  }
  function lobby() {
    state = null;
    paused = false;
    const best = record.day === dayOf() ? record.best : 0;
    render(
      'lobby',
      top('3분 원정대', '키메라 디펜스  /  ' + dayOf().slice(5).replace('-', '.')) +
        `<div class="call"><h2>세 친구를 골라 보세요</h2><span>5번의 교전과 보스전 · 전투 시간 최대 3분</span></div>
      <div class="cards">${names
        .map((id) => {
          const [name, role, element, key] = team[id];
          return btn(
            'unit-' + id,
            `<i></i>${portrait(id)}<strong>${name}</strong><small>${role} · <b style="color:${ink[key]}">${element}</b></small>`,
            'card',
          );
        })
        .join('')}</div>
      <div class="info" aria-live="polite" id="hint"></div>
      <footer>${btn('help', '놀이 방법', 'side')}${platform.audio ? btn('sound', platform.audio.label(), 'mini') : ''}${btn('start', '출발', 'gold')}${btn('records', best ? '최고 ' + number(best) + '점' : '내 기록', 'side')}</footer>`,
    );
    selection();
    for (const id of names)
      art.load(id).catch(() => {
        if (!events.signal.aborted) label('#hint', '그림을 받지 못했어요. 출발을 누르면 다시 받아요.');
      });
  }
  function selection() {
    for (const id of names) {
      const el = one('[data-act="unit-' + id + '"]'),
        i = selected.indexOf(id);
      el.setAttribute('aria-pressed', String(i >= 0));
      el.querySelector('i').textContent = i < 0 ? '' : i + 1;
    }
    const start = one('[data-act="start"]');
    start.disabled = selected.length !== 3;
    start.textContent = start.disabled ? `친구 ${selected.length} / 3` : '원정 출발';
    label(
      '#hint',
      start.disabled
        ? '빈자리에 데려갈 친구를 고르세요'
        : platform.cost
          ? '비춤 별 1개로 한 판 도전 · 첫 승리 후 나가도 사용해요'
          : selected.map(actorName).join('  +  ') + '   ·   누르면 선택 해제',
    );
  }
  function instructions() {
    render(
      'help',
      top('놀이 방법', '', 'lobby') +
        `<div class="paper">
      <h2>셋이 함께 적 대장을 잡아요</h2>
      <p><b>1.</b> 왕관을 쓴 적을 쓰러뜨리면 승리해요. 적을 누르면 공격 담당이 3초간 그 적을 노려요. 후방 사수나 뒤로 파고든 적부터 잡아도 돼요.</p>
      <p><b>2.</b> 기술은 각자 충전돼요. 방패로 적을 끌어오고 다친 친구는 치료해요. 다른 기술을 2.3초 안에 쓰면 이어치기가 터져요.</p>
      <p><b>3.</b> 테두리가 금빛일 때는 어디를 눌러도 대장에게 반격해요. 단일 공격은 막고 전체 공격은 피해를 절반으로 줄여요. 성공하면 다음 한 번은 쉬어요.</p>
      <p><b>4.</b> 이기면 합성, 먹이, 유물 중 하나를 골라요. 키메라가 있으면 마지막 보스의 방어막이 깨져요.</p>
      <p>승리 횟수와 남은 시간, 체력으로 점수를 매겨요. 준비와 정비 중엔 시간이 멈춰요. 매일 한국 시간 자정에 적과 보상이 바뀌어요.</p>
      </div><footer>${btn('lobby', '다시 고르기', 'gold')}</footer>`,
    );
  }
  function records() {
    const today = record.day === dayOf();
    render(
      'records',
      top('원정 기록', '', 'lobby') +
        `<div class="paper"><h2>오늘 최고 ${number(today ? record.best : 0)}점</h2>
      <p>오늘 도전 ${number(today ? record.attempts : 0)}회 · 역대 최고 ${number(record.allTime)}점</p>
      <p>모은 원정 조각 ✦ ${number(record.total)} · 오늘 ${number(today ? record.earned : 0)} / 10</p>
      <p>완주하면 10개, 패배해도 최소 1개를 받아요. 같은 날에는 더 잘한 만큼만 추가로 받아요.</p>
      <p>${crest() ? emblem() + ' ' + crest() + ' 원정 문장 해금 · ' : ''}${platform.rewardNote}</p><div id="note" aria-live="polite"></div></div>
      <footer>${platform.board ? btn('board', '토스 순위', 'side') : ''}${btn('lobby', '돌아가기', 'gold')}</footer>`,
    );
  }
  async function launch() {
    if (busy) return;
    busy = true;
    const version = ++serial;
    const s = state,
      id = s.path[s.round];
    render('wait', top('원정 준비 중') + '<h2>친구들이 모이고 있어요…</h2>');
    const pack = [...s.units.map((x) => x.id), ...[id, ...escortIds(id)].map((key) => 'en_' + key)];
    try {
      await Promise.all(pack.map((k) => art.load(k)));
      if (events.signal.aborted || version !== serial || state !== s) return;
      art.release([...names, ...pack]);
      if (!turn) {
        platform.start?.();
        turn = true;
      }
      begin(s);
      showFight();
      if (document.hidden) pause();
    } catch (e) {
      if (!events.signal.aborted && version === serial) {
        render(
          'wait',
          top('잠깐!') +
            '<h2>그림을 불러오지 못했어요</h2><footer>' +
            btn('retry', '다시 받기', 'gold') +
            '</footer>',
        );
      }
    } finally {
      if (serial === version) busy = false;
    }
  }
  function showFight() {
    paused = false;
    lastTime = performance.now();
    remainder = 0;
    const s = state;
    render(
      'fight',
      top((s.round === 5 ? '최종 보스' : '교전 ' + (s.round + 1) + ' / 5') + ' · ' + s.foe.name, '', 'pause') +
        `<div class="boss-strip"><b id="time"></b><div class="bar"><i></i><strong></strong></div></div>
      <div class="field"><canvas width="1000" height="425" aria-hidden="true"></canvas><button class="counter" type="button" data-act="brace" aria-label="적을 눌러 집중 공격, 금빛에 전장 터치로 대장 반격"><strong id="threat"></strong></button><div id="effect"></div></div>
      <div id="call" class="command"></div>
      <div class="squad">${s.units
        .map((u, i) =>
          btn(
            'tap-' + i,
            `
        <span>${u.name}</span><small></small><div class="hp"><i></i></div>`,
            'hero',
          ),
        )
        .join('')}</div>`,
    );
    drawFight();
  }
  function drawFight() {
    const s = state,
      last = s.units[s.order.at(-1)];
    const threat = incoming(s);
    label('#time', seconds(s) + '초');
    one('.bar i').style.width = (100 * s.foe.hp) / s.foe.max + '%';
    label('.bar strong', s.foe.hp + ' / ' + s.foe.max);
    const mode = counterWindow(s);
    const field = one('.counter');
    field.dataset.cue = mode;
    const hint = threat.aoe ? '전체 공격' : s.units[threat.target]?.name + ' 조심';
    const prompt = {
      gold: '✦ 지금 터치! 반격',
      armed: '반격 준비!',
      early: '조금 빨랐어요',
      cooling: hint + '!',
      wait: hint + ' · 금빛에 터치',
    };
    const lastParry = s.events.findLast((e) => e.kind === 'parry' && s.clock - e.t < 0.91);
    label(
      '#threat',
      prompt[mode] ??
        (lastParry
          ? lastParry.text + ' 성공!'
          : s.phase !== 'fight'
            ? ''
            : s.round === 5 && !s.joins
              ? '방어막 30%'
              : s.guard > s.clock
                ? '방패로 보호 중'
                : s.fragile > s.clock
                  ? '약점 노출'
                  : s.burn > s.clock
                    ? '불타는 중'
                    : ''),
    );
    const link = s.events.findLast((e) => e.kind === 'link' && s.clock - e.t < 1.15);
    const peel = s.events.findLast((e) => e.kind === 'peel' && s.clock - e.t < 0.93);
    label('#effect', peel ? '도발!' : link ? link.text + '!' : s.focus >= 0 ? '집중 공격' : '');
    const sounds = s.events.filter((e) => !heard.has(e));
    if (sounds.length) {
      sounds.forEach((e) => heard.add(e));
      if (sounds.some((e) => e.kind === 'parry')) sound('shield');
      else if (sounds.some((e) => e.kind === 'hurt' && e.motion?.fx === 'ward')) sound('shield');
      else if (sounds.some((e) => e.kind === 'hurt' || e.kind === 'hit'))
        sound(sounds.some((e) => e.motion?.heavy) ? 'slam' : 'hit');
    }
    label(
      '#call',
      s.phase !== 'fight'
        ? s.phase === 'lost'
          ? s.reason
          : '승리!'
        : mode === 'gold'
          ? '지금 전장을 눌러 대장에게 반격!'
          : s.focus >= 0
            ? s.foes[s.focus].name + ' 집중 공격 · ' + Math.ceil(s.focusUntil - s.clock) + '초'
            : last && s.units.some((u) => u.hp && !cooldown(s, u))
              ? '다른 기술로 이어치기 · ' + Math.max(0, s.window - s.clock).toFixed(1) + '초'
              : s.foes.slice(1).some((e) => e.hp)
                ? s.units.some((u) => u.hp && u.roles.includes('공격'))
                  ? '적을 누르면 집중 공격 · 대장을 잡으면 승리!'
                  : '대장을 잡으면 승리!'
                : '대장을 쓰러뜨려요!',
    );
    for (const [i, el] of [...root.querySelectorAll('.hero')].entries()) {
      const u = s.units[i],
        wait = cooldown(s, u);
      el.disabled = s.phase !== 'fight' || !u.hp || wait > 0;
      el.style.setProperty('--ink', ink[u.kind]);
      el.querySelector('small').textContent = !u.hp
        ? '쓰러짐'
        : wait > 0
          ? (u.roles.includes('방패') ? '도발' : u.roles.includes('치료') ? '회복' : '강타') +
            ' · ' +
            Math.ceil(wait) +
            '초'
          : last && last !== u
            ? relation(last, u).name
            : actionLabel(u);
      el.querySelector('.hp i').style.width = (100 * u.hp) / u.max + '%';
    }
    art.battlefield(one('.field canvas'), s, Math.max(0, remainder));
  }
  function reward() {
    const opts = choices(state);
    const mix = opts.filter((q) => q.type === 'mix');
    const next = mix.length ? mix[0].guest : null;
    const group = opts.map((q, n) => {
      if (q.type === 'mix') {
        const left = state.units[q.i],
          right = state.units[q.j];
        return btn(
          'pick-' + n,
          `<span>${left.name} + ${right.name}</span><strong>${q.recipe.name}</strong><small>${[...new Set([...left.roles, ...right.roles])].join(' + ')} · ${left.element}</small>`,
          'loot fuse',
        );
      }
      const food = q.type === 'food';
      const [name, desc] = food ? ['든든한 먹이', '체력 47% 회복 · 최대 체력 +22 · 공격 +3'] : relics[q.key];
      return btn(
        'pick-' + n,
        `<span>${food ? '먹이' : '유물'}</span><strong>${name}</strong><small>${desc}</small>`,
        'loot',
      );
    });
    render(
      'reward',
      top(state.clears + '교전 승리', '정비 시간은 무제한') +
        `<div class="call"><h2>다음 전투를 준비하세요</h2>
      <span>${state.units.map((u) => u.name + ' ' + Math.ceil((u.hp / u.max) * 100) + '%').join('  ·  ')}</span></div>
      <div class="prizes">${mix.length ? '<div>' + group.slice(0, mix.length).join('') + '</div>' : ''}<div>${group.slice(mix.length).join('')}</div></div>
      <div class="info">${next ? '합성하면 ' + actorName(next) + ' 합류 · ' : ''}${!state.joins ? '키메라로 보스 방어막을 깨세요' : '선택하면 다음 전투가 시작돼요'}</div>`,
    );
  }
  async function finish() {
    const s = state,
      won = s.phase === 'won',
      result = settle(record, s);
    record = result.record;
    blocked = true;
    render(
      'end',
      top(won ? '원정 성공' : '원정 종료') +
        `<div class="paper">
      <h2>${won ? '파괴의 왕을 물리쳤어요!' : s.reason}</h2>
      <strong class="score">${number(s.score)}점</strong>
      <p>승리 ${s.clears} / 6 · 반격 ${s.counters}회 · 이어치기 ${s.chains}회 · 전투 ${Math.floor(s.time / 60)}분 ${pad(Math.floor(s.time % 60))}초</p>
      <p>${result.delta ? '원정 조각 +' + result.delta : '오늘 받은 조각을 지켰어요'} · 오늘 최고 ${number(record.best)}점</p>
      <p id="note" aria-live="polite">기록 저장 중…</p></div>
      <footer>${platform.submit && s.score ? btn('submit', '점수 등록', 'side') : ''}${btn('lobby', '다시 도전', 'gold')}${btn('records', '내 기록', 'side')}</footer>`,
    );
    try {
      await platform.write(record, result.delta);
      label(
        '#note',
        won
          ? '다른 조합으로 최고 기록에 도전하세요'
          : !s.joins
            ? '다음엔 첫 보상에서 합성해 보세요'
            : '큰 공격 직전에 방패를 눌러 보세요',
      );
    } catch {
      label('#note', '저장할 수 없어 이번 실행 중에만 기록이 남아요.');
    } finally {
      endTurn();
      blocked = false;
    }
  }
  function pause() {
    paused = true;
    render(
      'paused',
      top('잠시 멈춤', '', 'resume') +
        `<div class="paper"><h2>전투를 잠시 쉬어요</h2><p>${state.clears ? '지금 나가면 도전이 끝나요.' : '전투 시간은 흐르지 않아요.'}</p></div>
      <footer>${btn('quit', '원정 포기', 'side')}${btn('resume', '계속 싸우기', 'gold')}</footer>`,
    );
  }
  function back() {
    if (blocked) return;
    if (root.dataset.view === 'fight') {
      if (state.phase === 'fight') pause();
      return;
    }
    if (root.dataset.view === 'paused') {
      showFight();
      return;
    }
    if (root.dataset.view === 'reward' || (state?.clears && root.dataset.view === 'wait')) {
      if (one('header button').dataset.act === 'quit') return close();
      one('header button').textContent = '정말 나가기';
      one('header button').dataset.act = 'quit';
      return;
    }
    if (root.dataset.view === 'records' || root.dataset.view === 'help') {
      lobby();
      return;
    }
    close();
  }
  root.addEventListener(
    'click',
    async (e) => {
      const button = e.target.closest('button[data-act]');
      if (!button || button.disabled || blocked) return;
      const id = button.dataset.act,
        [verb, q] = id.split('-');
      if (id === 'sound') {
        platform.audio.toggle();
        button.textContent = platform.audio.label();
        return;
      }
      if (id === 'home' || id === 'pause') return back();
      if (id === 'quit') return close();
      if (id === 'resume') return showFight();
      if (busy) return;
      if (id === 'brace') {
        if (state.phase === 'fight') {
          const pick = art.pick(e.clientX, e.clientY, one('.field canvas'));
          if (counterWindow(state) === 'gold' || pick < 0) brace(state);
          else if (focus(state, pick)) sound('click');
          drawFight();
        }
        return;
      }
      if (verb === 'tap') {
        if (tapUnit(state, Number(q))) {
          sound('evolve');
          if (state.phase === 'fight') drawFight();
        }
        return;
      }
      sound('click');
      if (verb === 'unit') {
        if (selected.includes(q)) selected = selected.filter((k) => k !== q);
        else if (selected.length < 3) selected.push(q);
        else {
          label('#hint', '선택한 친구 한 명을 먼저 눌러 빼 주세요.');
          return;
        }
        selection();
      } else if (id === 'start') {
        state = startRun(selected);
        await launch();
      } else if (id === 'retry') await launch();
      else if (verb === 'pick' && pickReward(state, Number(q))) await launch();
      else if (id === 'help') instructions();
      else if (id === 'records') records();
      else if (id === 'lobby') lobby();
      else if (id === 'submit' || id === 'board') {
        button.disabled = true;
        try {
          if (id === 'submit') {
            const res = await platform.submit(state.score);
            if (res?.statusCode === 'SUCCESS') {
              button.textContent = '순위 보기';
              button.dataset.act = 'board';
              label('#note', '점수를 등록했어요.');
            } else
              label(
                '#note',
                res?.statusCode === 'PROFILE_NOT_FOUND'
                  ? '토스 게임 프로필을 먼저 만들어 주세요.'
                  : '순위표를 사용할 수 없어요.',
              );
          } else await platform.board();
        } catch {
          label('#note', '토스 순위표에 연결할 수 없어요. 내 기록은 그대로예요.');
        } finally {
          button.disabled = false;
        }
      }
    },
    opts,
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && root.dataset.view === 'fight' && state.phase === 'fight') pause();
    },
    opts,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Space' && !e.repeat && root.dataset.view === 'fight' && state.phase === 'fight') {
        e.preventDefault();
        e.stopPropagation();
        brace(state);
        drawFight();
        return;
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        back();
      }
    },
    { ...opts, capture: true },
  );
  const unsubscribe = platform.onBack?.(back);
  events.signal.addEventListener('abort', () => unsubscribe?.());
  function frame(ms) {
    if (events.signal.aborted) return;
    ticket = requestAnimationFrame(frame);
    const dt = Math.min(0.25, (ms - lastTime) / 1000);
    lastTime = ms;
    if (root.dataset.view === 'lobby' && ms - lastPose >= 95) {
      lastPose = ms;
      root.querySelectorAll('[data-art]').forEach((cv, i) => art.portrait(cv, ms / 1000 + i * 0.3));
    }
    if (root.dataset.view !== 'fight' || paused) return;
    remainder += Math.max(0, dt);
    while (remainder >= fixedStep && state.phase === 'fight') {
      step(state);
      remainder -= fixedStep;
    }
    if (state.phase !== 'fight') {
      // Finish the last actual impact and the fall before removing the canvas.
      // This half second costs no battle time or combo charge.
      if (remainder < 0.53) {
        drawFight();
        return;
      }
      sound(state.phase === 'lost' ? 'lose' : 'win');
      if (state.phase === 'reward') reward();
      else finish();
    } else drawFight();
  }
  lobby();
  ticket = requestAnimationFrame(frame);
  return { back, close };
}
