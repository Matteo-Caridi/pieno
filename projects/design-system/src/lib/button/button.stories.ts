import type { Meta, StoryObj } from '@storybook/angular';
import { Button } from './button';

type Args = Button & { label: string };

const meta: Meta<Args> = {
  title: 'Componenti/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Si applica come attributo a un `<button>` o a un `<a>` nativo: tastiera, invio dei form e semantica restano quelli del browser. ' +
          'Durante `loading` il pulsante resta raggiungibile da tastiera ma non ripete l’azione.',
      },
    },
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: { label: 'Usa la mia posizione', variant: 'primary', size: 'md', loading: false, block: false },
  render: (args) => ({
    props: args,
    template: `<button pnButton type="button" [variant]="variant" [size]="size" [loading]="loading" [block]="block">{{ label }}</button>`,
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
        <button pnButton type="button">Usa la mia posizione</button>
        <button pnButton type="button" variant="secondary">Cerca</button>
        <button pnButton type="button" variant="ghost" size="sm">Cambia</button>
        <button pnButton type="button" variant="danger">Elimina</button>
      </div>`,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div style="display:flex;gap:12px;align-items:center">
        <button pnButton type="button" size="sm">Piccolo</button>
        <button pnButton type="button">Medio</button>
        <button pnButton type="button" size="lg">Grande</button>
      </div>`,
  }),
};

export const States: Story = {
  name: 'Stati',
  parameters: {
    docs: {
      description: {
        story:
          'Hover e pressione sono un velo del colore del contenuto sopra lo sfondo (8% e 14%, token `state.hover` e `state.pressed`), ' +
          'quindi funzionano su ogni variante e in entrambi i temi. Alla pressione il pulsante si riduce del 2%. ' +
          'L’hover compare solo sui dispositivi con puntatore, per non restare acceso dopo un tocco.',
      },
    },
  },
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(4,max-content);gap:12px 16px;align-items:center">
        @for (v of ['primary', 'secondary', 'ghost', 'danger']; track v) {
          <button pnButton type="button" [variant]="v">Normale</button>
          <button pnButton type="button" [variant]="v" style="--_state: var(--pn-state-hover)">Hover</button>
          <button pnButton type="button" [variant]="v" style="--_state: var(--pn-state-pressed); scale: .98">Premuto</button>
          <button pnButton type="button" [variant]="v" disabled>Disattivato</button>
        }
      </div>`,
  }),
};

export const Loading: Story = { args: { loading: true, label: 'Cerco la tua posizione', size: 'lg', block: true } };

export const AsLink: Story = {
  name: 'Come link',
  render: () => ({ template: `<a pnButton variant="secondary" href="#">Indicazioni stradali</a>` }),
};
