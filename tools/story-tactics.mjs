// Play only through normal reward, move, formation, defence and rush inputs.
import assert from 'node:assert/strict';
import * as G from '../src/logic/gauntlet.js';
import { fieldCards, assessment } from '../src/logic/stageTactics.js';
import { orderBase } from '../src/logic/bases.js';
import { volleyPlan, defendVolley, barrierOffer } from '../src/logic/siegeVolley.js';

const seat = (index) => ({ where: 'seat', index });
function put(s, d, from, to) {
  assert.ok(s.seats[to] == null);
  assert.ok(G.moveAnimal(s, d, from, seat(to)).ok);
}
export function arrangeRoles(s, d) {
  const info = G.stageStrategy(s);
  if (!info?.active) return;
  if (!info.roles) {
    for (let i = 0; i < s.bench.length; i++) {
      const u = s.bench[i];
      if (!u || !info.help.includes(u.stats.name)) continue;
      if (s.field.length >= G.fieldMax(s, d)) break;
      put(s, d, { where: 'bench', index: i }, s.seats.indexOf(null));
      break;
    }
  }
  const cards = fieldCards(s, G.prepStyle);
  if (!assessment(s.stage.id, cards).roles) return;
  const v = volleyPlan(s);
  const need = v && v.key !== 'guard';
  if (assessment(s.stage.id, cards).ready && (!need || v.prepared)) return;
  // Search only visible seats. Never drag onto another animal or auto-fuse.
  let best = -Infinity,
    want = null;
  const before = cards.map((c) => c.seat);
  const field = s.field.map((u) => ({ ...u })),
    view = { ...s, field, seats: s.seats.slice() };
  const free = new Set(
    s.seats.map((id, i) => (id == null || cards.some((c) => c.id === id) ? i : -1)).filter((i) => i !== -1),
  );
  const units = cards.map((c) => field.find((u) => u.uid === c.id));
  function visit(i, cost) {
    if (-cost <= best) return;
    if (i < cards.length) {
      const c = cards[i];
      for (const to of new Set([before[i], 0, 1, 2, 3, 4, 5, 6, 7, 8])) {
        if (!free.has(to)) continue;
        free.delete(to);
        c.seat = to;
        units[i].seat = to;
        visit(
          i + 1,
          cost + (to === before[i] ? 0 : 1) + Math.abs(Math.floor(before[i] / 3) - Math.floor(to / 3)) * 0.5,
        );
        free.add(to);
      }
      return;
    }
    if (!assessment(s.stage.id, cards).ready) return;
    const seats = s.seats.slice();
    for (const pos of before) seats[pos] = null;
    for (const card of cards) seats[card.seat] = card.id;
    view.seats = seats;
    const score = -cost - (need && !volleyPlan(view).prepared ? 12 : 0);
    if (score > best) {
      best = score;
      want = cards.map((c) => c.seat);
    }
  }
  visit(0, 0);
  if (!want) return;
  for (let i = 0; i < cards.length; i++) {
    const id = cards[i].id,
      to = want[i];
    if (s.seats[to] === id) continue;
    if (s.seats[to] != null) put(s, d, seat(to), s.seats.indexOf(null));
    put(s, d, seat(s.seats.indexOf(id)), to);
  }
  assert.ok(G.stageStrategy(s).ready);
}
export function usePlan(s, player, hooks) {
  const id = s.stage.id;
  if (id === 'stage-6') player = { ...player, rush: [2, 5] };
  return [
    player,
    {
      tick: (...args) => {
        hooks.tick?.(...args);
        const h = s.hanta;
        if (!h || s.charging) return;
        const defend = id === 'stage-10' || (id === 'stage-13' && Math.floor(s.encTime / 6) % 3 === 2);
        if (defend && h.target !== 'u') orderBase(s, 'u');
        if (!defend && id === 'stage-13' && h.target === 'u' && h.volley?.key !== 'guard') orderBase(s, 'u');
        const shield = barrierOffer(s);
        if (shield?.ready && shield.seconds <= 2) defendVolley(s);
      },
    },
  ];
}
