import type { Meta, StoryObj } from '@storybook/angular';

const semantic = [
  ['--pn-color-canvas', 'Sfondo della pagina'],
  ['--pn-color-surface', 'Superfici e card'],
  ['--pn-color-surface-sunken', 'Superfici incassate, segnaposto'],
  ['--pn-color-border', 'Bordi e separatori'],
  ['--pn-color-text', 'Testo'],
  ['--pn-color-text-muted', 'Testo secondario'],
  ['--pn-color-price', 'Cartello prezzo'],
  ['--pn-color-best', 'Prezzo migliore'],
  ['--pn-color-more-expensive', 'Differenza di prezzo'],
  ['--pn-color-stale-bg', 'Dato vecchio, sfondo'],
  ['--pn-color-link', 'Link'],
  ['--pn-color-focus', 'Anello di focus'],
];

const primitives = [
  ['Asfalto', ['950', '900', '800', '700', '300'].map((s) => `--pn-asphalt-${s}`)],
  ['Linea di corsia', ['100', '300'].map((s) => `--pn-lane-${s}`)],
  ['Segnaletica blu', ['700', '300'].map((s) => `--pn-sign-blue-${s}`)],
  ['Verde autostrada', ['700', '300'].map((s) => `--pn-motorway-green-${s}`)],
  ['Rosso freno', ['700', '300'].map((s) => `--pn-brake-red-${s}`)],
] as const;

const meta: Meta = {
  title: 'Fondamenta/Token',
  parameters: {
    docs: {
      description: {
        component:
          'Due livelli. I primitivi prendono i colori della strada: asfalto, linee di corsia, segnaletica, verde autostrada. ' +
          'I semantici dicono a cosa servono. Il tema scuro rimappa solo i semantici, quindi i componenti non sanno quale tema è attivo.',
      },
    },
  },
};

export default meta;

const swatch = `display:grid;grid-template-columns:56px 1fr;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--pn-color-border)`;
const chip = `width:56px;height:40px;border-radius:8px;border:1px solid var(--pn-color-border)`;

export const Semantic: StoryObj = {
  name: 'Colori semantici',
  render: () => ({
    props: { semantic },
    template: `
      <div style="max-width:560px">
        @for (t of semantic; track t[0]) {
          <div style="${swatch}">
            <span style="${chip}" [style.background]="'var(' + t[0] + ')'"></span>
            <span><code>{{ t[0] }}</code><br /><small style="color:var(--pn-color-text-muted)">{{ t[1] }}</small></span>
          </div>
        }
      </div>`,
  }),
};

export const Primitives: StoryObj = {
  name: 'Primitivi',
  render: () => ({
    props: { primitives },
    template: `
      @for (group of primitives; track group[0]) {
        <h3 style="font-family:var(--pn-font-display);margin:16px 0 8px">{{ group[0] }}</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          @for (name of group[1]; track name) {
            <div style="display:grid;gap:4px;font-size:12px">
              <span style="${chip};width:88px" [style.background]="'var(' + name + ')'"></span>
              <code>{{ name }}</code>
            </div>
          }
        </div>
      }`,
  }),
};

export const Typography: StoryObj = {
  name: 'Tipografia',
  render: () => ({
    template: `
      <div style="display:grid;gap:16px;max-width:560px">
        <p style="font:700 2.5rem/1 var(--pn-font-display);margin:0">1,85<sup style="font-size:.58em">9</sup></p>
        <p style="font:700 1.75rem/1.1 var(--pn-font-display);margin:0">Dove fai il pieno?</p>
        <p style="font:600 1rem/1.4 var(--pn-font-text);margin:0">Q8, Via Botticelli 179, Torino</p>
        <p style="font:400 .9375rem/1.5 var(--pn-font-text);color:var(--pn-color-text-muted);margin:0">
          Barlow Condensed per prezzi e titoli, come i caratteri stretti dei cartelli stradali; Barlow per il testo.
          Entrambi serviti dal sito, senza chiamate esterne.
        </p>
      </div>`,
  }),
};
