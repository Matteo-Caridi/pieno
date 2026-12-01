import type { Meta, StoryObj } from '@storybook/angular';
import { PriceTag } from './price-tag';

const meta: Meta<PriceTag> = {
  title: 'Componenti/PriceTag',
  component: PriceTag,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Il prezzo come sui totem dei distributori: due decimali a piena altezza e il terzo in apice. ' +
          'Riceve millesimi di euro interi, per non sommare errori di arrotondamento. ' +
          'Per i lettori di schermo è un’immagine con etichetta, per esempio “1,859 euro al litro”.',
      },
    },
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['plain', 'sign', 'best'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    milli: { control: { type: 'number', min: 0, max: 4999, step: 1 } },
  },
  args: { milli: 1859, tone: 'sign', size: 'lg', unit: '€/litro' },
};

export default meta;
type Story = StoryObj<PriceTag>;

export const Sign: Story = {};
export const Best: Story = { args: { tone: 'best' } };
export const Plain: Story = { args: { tone: 'plain', size: 'md', unit: '' } };
export const Methane: Story = { name: 'Metano (al kg)', args: { milli: 1499, unit: '€/kg' } };

export const Scale: Story = {
  name: 'Tutte le misure',
  render: () => ({
    template: `
      <div style="display:flex;gap:16px;align-items:end">
        <pn-price-tag [milli]="1729" tone="best" size="lg" unit="€/litro" />
        <pn-price-tag [milli]="1749" tone="sign" size="md" />
        <pn-price-tag [milli]="1769" size="md" />
        <pn-price-tag [milli]="1789" size="sm" />
      </div>`,
  }),
};
