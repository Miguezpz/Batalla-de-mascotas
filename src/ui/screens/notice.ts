import { $, html, renderActions, type Action, type Screen } from '../router';

/** Pantalla simple con un mensaje y botones (esperas, errores, avisos). */
export function noticeScreen(opts: { title: string; text?: string; spinner?: boolean; extra?: string; actions: Action[] }): Screen {
  return (root) => {
    root.append(html(`
      <section class="screen screen--center notice">
        <div class="card notice-card">
          ${opts.spinner ? '<div class="spinner" aria-hidden="true"></div>' : ''}
          <h1 class="title" tabindex="-1">${opts.title}</h1>
          ${opts.text ? `<p class="lead">${opts.text}</p>` : ''}
          ${opts.extra ?? ''}
          <div class="row actions"></div>
        </div>
      </section>`));
    renderActions($(root, '.actions'), opts.actions);
  };
}
