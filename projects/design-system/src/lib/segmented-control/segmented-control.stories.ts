import type { Meta, StoryObj } from '@storybook/angular';
import { SegmentedControl } from './segmented-control';

const fuels = [
  { value: 'benzina', label: 'Benzina' },
  { value: 'gasolio', label: 'Gasolio' },
  { value: 'gpl', label: 'GPL' },
  { value: 'metano', label: 'Metano' },
];

const meta: Meta<SegmentedControl<string>> = {
  title: 'Componenti/SegmentedControl',
  component: SegmentedControl,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Scelta singola costruita su radio nativi dentro un `fieldset`: frecce per spostarsi, un solo arresto di tabulazione ' +
          'e annuncio del gruppo vengono dal browser. Con `fill` le opzioni dividono la larghezza in colonne uguali ' +
          'e vanno a capo solo quando il testo è ingrandito.',
      },
    },
  },
  args: { legend: 'Carburante', options: fuels, value: 'benzina', fill: false },
  render: (args) => ({
    props: args,
    template: `
      <div style="max-width:360px">
        <pn-segmented-control [legend]="legend" [options]="options" [(value)]="value" [fill]="fill" />
        <p style="margin-top:12px;color:var(--pn-color-text-muted)">Selezionato: {{ value }}</p>
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<SegmentedControl<string>>;

export const Fuels: Story = { name: 'Carburante' };
export const Fill: Story = { name: 'A tutta larghezza', args: { fill: true } };
export const Service: Story = {
  name: 'Self o servito',
  args: {
    legend: 'Modalità di servizio',
    fill: true,
    value: 'self',
    options: [
      { value: 'self', label: 'Self' },
      { value: 'servito', label: 'Servito' },
    ],
  },
};
