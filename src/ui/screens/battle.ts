import { $, html, renderActions, type Action, type Screen } from '../router';
import { asset, ATTACK_LABEL, PHOTO_SIZES, photoImg } from '../assets';
import { handSvg } from '../hands';
import type { Attack } from '../../data/attacks';
import type { Pet } from '../../data/pets';
import type { BattleResult, Outcome } from '../../game/combat';

export interface BattleOptions {
  me: { pet: Pet; label: string };
  rival: { pet: Pet; label: string };
  /** Resuelve el combate (CPU local o servidor). */
  resolve: (order: Attack[]) => Promise<{ rivalOrder: readonly Attack[]; result: BattleResult }>;
  waitingText?: string;
  /** Mensaje y botones al terminar. */
  finish: (result: BattleResult) => { message: string; actions: Action[] };
  /** Permite al modo mostrar avisos (p. ej. "tu rival ya eligió"). */
  bindNotice?: (setNotice: (text: string) => void) => void;
}

const MARK: Record<Outcome, string> = { win: '🏆', lose: '💀', tie: '🤝' };
const OUTCOME_TEXT: Record<Outcome, string> = { win: 'Ganas la ronda', lose: 'Pierdes la ronda', tie: 'Empate' };
const CHANT = ['Piedra…', 'papel…', '¡o tijera!'] as const;
/** Duración de cada golpe de la mano contra la palma (ms). */
const BEAT = 210;
/** Tiempo que se queda visible el resultado de cada ronda (ms). */
const HOLD = 750;

export function battleScreen(opts: BattleOptions): Screen {
  return (root) => {
    const { me, rival } = opts;
    const total = me.pet.attacks.length;

    root.append(html(`
      <section class="screen screen--wide battle">
        <h1 class="title" tabindex="-1">¡Combate!</h1>
        <div class="versus">
          <figure class="card fighter" data-side="me">
            ${photoImg(me.pet.id, PHOTO_SIZES.fighter)}
            <figcaption><span class="tag">${me.label}</span> ${me.pet.name}</figcaption>
            <output class="score" data-score="me">🏆 0</output>
          </figure>
          <div class="vs" aria-hidden="true">VS</div>
          <figure class="card fighter" data-side="rival">
            ${photoImg(rival.pet.id, PHOTO_SIZES.fighter)}
            <figcaption><span class="tag tag-rival">${rival.label}</span> ${rival.pet.name}</figcaption>
            <output class="score" data-score="rival">💀 0</output>
          </figure>
        </div>

        <div class="stage">
          <div class="card picker">
            <h2 class="subtitle">Elige el orden de tus ${total} ataques</h2>
            <ol class="slots" aria-label="Orden elegido">
              ${Array.from({ length: total }, (_, i) => `<li class="slot" data-slot="${i}"><span>${i + 1}</span></li>`).join('')}
            </ol>
            <div class="attack-grid">
              ${me.pet.attacks.map((a, i) => `
                <button type="button" class="attack-btn" data-index="${i}" data-attack="${a}">
                  <img src="${asset.attack(a)}" alt=""><span>${ATTACK_LABEL[a]}</span>
                </button>`).join('')}
            </div>
            <div class="row picker-actions">
              <button type="button" class="btn" data-undo disabled>Deshacer</button>
              <button type="button" class="btn btn-primary" data-fight disabled>¡Pelear!</button>
            </div>
          </div>

          <p class="notice-line" role="status"></p>
          <div class="card duel" hidden style="--beat: ${BEAT}ms">
            <p class="duel-round"></p>
            <div class="duel-hands">
              <figure class="duel-side" data-side="me">${handSvg('me')}<figcaption>${me.pet.name}</figcaption></figure>
              <figure class="duel-side" data-side="rival">${handSvg('rival')}<figcaption>${rival.pet.name}</figcaption></figure>
            </div>
            <p class="duel-chant" aria-hidden="true"></p>
            <button type="button" class="btn skip" data-skip>Saltar animación</button>
          </div>
          <ol class="rounds" hidden aria-label="Rondas"></ol>
          <div class="result" hidden>
            <p class="result-text" role="status"></p>
            <div class="row actions"></div>
          </div>
        </div>
      </section>`));

    const picker = $(root, '.picker');
    const undoBtn = $(root, '[data-undo]') as HTMLButtonElement;
    const fightBtn = $(root, '[data-fight]') as HTMLButtonElement;
    const noticeLine = $(root, '.notice-line');
    const roundsList = $(root, '.rounds');
    const resultBox = $(root, '.result');
    const attackBtns = [...root.querySelectorAll<HTMLButtonElement>('.attack-btn')];
    const slots = [...root.querySelectorAll<HTMLElement>('.slot')];

    const chosen: { attack: Attack; index: number }[] = [];
    let alive = true;

    const paint = () => {
      slots.forEach((slot, i) => {
        const c = chosen[i];
        slot.classList.toggle('filled', !!c);
        slot.innerHTML = c ? `<img src="${asset.attack(c.attack)}" alt="${ATTACK_LABEL[c.attack]}">` : `<span>${i + 1}</span>`;
      });
      attackBtns.forEach((b) => (b.disabled = chosen.some((c) => c.index === Number(b.dataset.index))));
      undoBtn.disabled = chosen.length === 0;
      fightBtn.disabled = chosen.length !== total;
      if (chosen.length === total) fightBtn.focus();
    };

    attackBtns.forEach((b) =>
      b.addEventListener('click', () => {
        if (chosen.length >= total) return;
        chosen.push({ attack: b.dataset.attack as Attack, index: Number(b.dataset.index) });
        paint();
      }),
    );
    undoBtn.addEventListener('click', () => {
      chosen.pop();
      paint();
    });

    opts.bindNotice?.((text) => {
      if (alive) noticeLine.textContent = text;
    });

    fightBtn.addEventListener('click', async () => {
      const order = chosen.map((c) => c.attack);
      picker.querySelectorAll('button').forEach((b) => (b.disabled = true));
      picker.classList.add('locked');
      noticeLine.textContent = opts.waitingText ?? '';

      const { rivalOrder, result } = await opts.resolve(order);
      if (!alive) return;
      noticeLine.textContent = '';
      picker.hidden = true;
      roundsList.hidden = false;

      const duel = $(root, '.duel');
      const duelRound = $(duel, '.duel-round');
      const chant = $(duel, '.duel-chant');
      const skipBtn = $(duel, '[data-skip]') as HTMLButtonElement;
      const sides = { me: $(duel, '[data-side=me]'), rival: $(duel, '[data-side=rival]') };
      const hands = { me: $(sides.me, 'svg'), rival: $(sides.rival, 'svg') };

      // Con "Saltar" (o movimiento reducido) las rondas salen casi de golpe.
      let skip = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let wake: (() => void) | null = null;
      const sleep = (ms: number) =>
        skip
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              const done = () => {
                clearTimeout(timer);
                wake = null;
                resolve();
              };
              const timer = setTimeout(done, ms);
              wake = done;
            });
      const restart = (el: Element, cls: string) => {
        el.classList.remove(cls);
        void (el as HTMLElement).offsetWidth; // reinicia la animación CSS
        el.classList.add(cls);
      };
      skipBtn.hidden = skip;
      skipBtn.addEventListener('click', () => {
        skip = true;
        skipBtn.hidden = true;
        duel.classList.remove('is-shaking');
        wake?.();
      });
      duel.hidden = false;

      let wins = 0;
      let losses = 0;

      for (let i = 0; i < order.length; i++) {
        const outcome = result.rounds[i]!;
        const mine = order[i]!;
        const theirs = rivalOrder[i]!;
        duelRound.textContent = `Ronda ${i + 1} de ${order.length}`;

        // Las dos manos en puño golpean la palma: piedra… papel… ¡o tijera!
        if (!skip) {
          hands.me.dataset.shape = hands.rival.dataset.shape = 'piedra';
          sides.me.classList.remove('is-loser');
          sides.rival.classList.remove('is-loser');
          duel.classList.remove('is-revealed');
          restart(duel, 'is-shaking');
          for (const word of CHANT) {
            chant.textContent = word;
            restart(chant, 'beat');
            await sleep(BEAT);
            if (!alive) return;
          }
          duel.classList.remove('is-shaking');
        }

        // Al tercer golpe cada mano muestra su ataque.
        hands.me.dataset.shape = mine;
        hands.rival.dataset.shape = theirs;
        sides.me.classList.toggle('is-loser', outcome === 'lose');
        sides.rival.classList.toggle('is-loser', outcome === 'win');
        if (skip) duel.classList.add('is-revealed');
        else restart(duel, 'is-revealed');
        chant.textContent = `${MARK[outcome]} ${OUTCOME_TEXT[outcome]}`;

        if (outcome === 'win') wins++;
        if (outcome === 'lose') losses++;
        roundsList.append(html(`
          <li class="round round-${outcome}">
            <span class="round-n">${i + 1}</span>
            <img src="${asset.attack(mine)}" alt="${ATTACK_LABEL[mine]}">
            <span class="round-mark" title="${OUTCOME_TEXT[outcome]}">${MARK[outcome]}</span>
            <img src="${asset.attack(theirs)}" alt="${ATTACK_LABEL[theirs]}">
            <span class="sr-only">${OUTCOME_TEXT[outcome]}</span>
          </li>`));
        $(root, '[data-score=me]').textContent = `🏆 ${wins}`;
        $(root, '[data-score=rival]').textContent = `💀 ${losses}`;

        await (skip ? new Promise((r) => setTimeout(r, 120)) : sleep(HOLD));
        if (!alive) return;
      }

      skipBtn.hidden = true;
      const end = opts.finish(result);
      resultBox.hidden = false;
      resultBox.classList.add(`result-${result.outcome}`);
      $(root, '.stage').classList.add('is-done');
      $(root, '.result-text').textContent = end.message;
      renderActions($(root, '.actions'), end.actions);
      ($(root, '.actions').firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
      resultBox.scrollIntoView({ behavior: skip ? 'auto' : 'smooth', block: 'nearest' });
    });

    paint();
    return () => {
      alive = false;
    };
  };
}
