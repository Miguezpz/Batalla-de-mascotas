import { $, html, renderActions, type Action, type Screen } from '../router';
import { asset, ATTACK_LABEL } from '../assets';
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

export function battleScreen(opts: BattleOptions): Screen {
  return (root) => {
    const { me, rival } = opts;
    const total = me.pet.attacks.length;

    root.append(html(`
      <section class="screen battle">
        <h1 class="title" tabindex="-1">¡Combate!</h1>
        <div class="versus">
          <figure class="card fighter">
            <img src="${asset.photo(me.pet.id)}" alt="">
            <figcaption><span class="tag">${me.label}</span> ${me.pet.name}</figcaption>
            <output class="score" data-score="me">🏆 0</output>
          </figure>
          <div class="vs" aria-hidden="true">VS</div>
          <figure class="card fighter">
            <img src="${asset.photo(rival.pet.id)}" alt="">
            <figcaption><span class="tag tag-rival">${rival.label}</span> ${rival.pet.name}</figcaption>
            <output class="score" data-score="rival">💀 0</output>
          </figure>
        </div>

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
          <div class="row">
            <button type="button" class="btn" data-undo disabled>Deshacer</button>
            <button type="button" class="btn btn-primary" data-fight disabled>¡Pelear!</button>
          </div>
        </div>

        <p class="notice-line" role="status"></p>
        <ol class="rounds" hidden aria-label="Rondas"></ol>
        <div class="result" hidden>
          <p class="result-text" role="status"></p>
          <div class="row actions"></div>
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

      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const delay = reduced ? 120 : 650;
      let wins = 0;
      let losses = 0;

      for (let i = 0; i < order.length; i++) {
        await new Promise((r) => setTimeout(r, delay));
        if (!alive) return;
        const outcome = result.rounds[i]!;
        if (outcome === 'win') wins++;
        if (outcome === 'lose') losses++;
        const mine = order[i]!;
        const theirs = rivalOrder[i]!;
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
      }

      await new Promise((r) => setTimeout(r, delay / 2));
      if (!alive) return;
      const end = opts.finish(result);
      resultBox.hidden = false;
      resultBox.classList.add(`result-${result.outcome}`);
      $(root, '.result-text').textContent = end.message;
      renderActions($(root, '.actions'), end.actions);
      ($(root, '.actions').firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
      resultBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    });

    paint();
    return () => {
      alive = false;
    };
  };
}
