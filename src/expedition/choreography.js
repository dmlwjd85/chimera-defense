// Pick the clip before the wind-up. Remember it on the hit event so another
// input, a heal or a death cannot change a strike already being drawn.
export const fixedStep = 0.05;
const scripts = {
  dog: ['spring/rush', 'grab/bite', 'a2/slash'],
  bighorn: ['spring/rush', 'sweep/slash', 'a2/rush'],
  wolf: ['spring/bite', 'b1/claw', 'a2/moon'],
  fox: ['spring/claw', 'shot/flare', 'a2/bite'],
  tiger: ['spring/claw', 'sweep/slash', 'a2/claw'],
  rabbit: ['pop/moon', 'shot/moon', 'a2/moon'],
  en_normal: ['jab/venom', 'a2/venom', 'sweep/quake'],
  en_tough: ['a1/venom', 'b2/venom', 'a2/quake'],
  en_fast: ['b1/venom', 'a1/venom', 'sweep/venom'],
  en_skeleton: ['sweep/venom', 'a1/venom', 'a2/quake'],
  en_boss_boar: ['gore/venom', 'rip/venom', 'stomp/quake', 'charge/venom', 'sweep/venom', 'quake/quake'],
  en_destroyer: ['claw/venom', 'ram/venom', 'smash/quake', 'sever/venom', 'grab/venom', 'spikes/quake'],
};
export function attack(actor, turn, skill = false) {
  const parts = actor.parts,
    enemy = actor.id.startsWith('en_'),
    boss = actor.id === 'en_boss_boar' || actor.id === 'en_destroyer';
  const id = parts ? parts[turn % parts.length] : actor.id;
  const list = scripts[id];
  const [natural, mark] = list[turn % list.length].split('/');
  const heavy = skill || turn % 3 === 2;
  const ranged = !skill && !parts && ['shot', 'pop'].includes(natural);
  const clip = skill
    ? parts
      ? turn % 2
        ? 'ult2'
        : 'ult'
      : 'el'
    : parts
      ? heavy
        ? 'flip'
        : turn % 2
          ? 'rush'
          : 'spring'
      : natural;
  const fx = skill
    ? { dog: 'rush', fox: 'flare', tiger: 'claw', bighorn: 'rush', rabbit: 'moon', wolf: 'bite' }[id]
    : mark;
  return {
    clip,
    fx,
    heavy,
    ranged,
    enemy,
    boss,
    lead: skill ? 0 : boss ? 0.62 : enemy ? 0.5 : heavy ? 0.42 : 0.34,
    hold: skill ? 0.096 : heavy ? 0.084 : 0.052,
    recover: skill ? 0.48 : boss ? 0.54 : heavy ? 0.38 : 0.285,
    lift: skill
      ? 0
      : ranged
        ? 9
        : fx === 'quake'
          ? 53
          : id === 'fox' || id === 'wolf'
            ? 62
            : fx === 'rush'
              ? 7
              : heavy
                ? 41
                : 22,
  };
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
export const impactAt = (next) => Math.ceil(next / fixedStep - 1e-7) * fixedStep;
// A negative age is anticipation. Hold ONLY these joints on impact. The
// countdown, tap window and other animals continue at normal speed.
export function pathAt(move, age) {
  const load = move.lead ? clamp(1 + age / move.lead) : 1;
  const release = smooth((age - move.hold) / move.recover);
  const crouch = Math.sin(Math.PI * smooth(load / 0.53));
  const dash = smooth((load - 0.34) / 0.66);
  const thrust = dash * (1 - release);
  const airborne = Math.sin(Math.PI * thrust);
  const pull = move.boss ? 35 : 18;
  const x = -pull * crouch + (move.lead ? (move.ranged ? 20 : 0) : 22) * thrust;
  const y = crouch * 7 - move.lift * airborne * (age < 0 ? 1 : 0.48);
  return { x, y, load, release, reach: move.ranged || !move.lead ? 0 : thrust, thrust, crouch };
}
// The contact frame varies with the species. Boss sheets encode it in hold,
// animal sheets in hit. Never estimate the contact frame from clip length.
export function contactPhase(clip, path) {
  const hit = clip.hit ?? clip.hold?.[0] ?? Math.floor(0.4 * clip.n);
  const p = hit * path.load + path.release * (clip.n - 1 - hit);
  return (Math.floor(p + 1e-6) + 0.5) / clip.n;
}
