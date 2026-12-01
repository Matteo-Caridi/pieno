import AxeBuilder from '@axe-core/playwright';
import { Page, expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const fixture = readFileSync(join(__dirname, 'fixtures/stations.json'), 'utf8');
const blankStyle = JSON.stringify({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#e8eae4' } }] });

async function open(page: Page) {
  await page.route('**/data/stations.json', (route) => route.fulfill({ body: fixture, contentType: 'application/json' }));
  // Map tiles never leave the test machine.
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ body: blankStyle, contentType: 'application/json' }));
  await page.goto('/');
}

async function locate(page: Page) {
  await page.getByRole('button', { name: 'Usa la mia posizione' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /distributori entro 5 km/ })).toBeVisible();
}

const isWide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 900;

test('lists nearby stations from the cheapest, ties broken by distance', async ({ page }) => {
  await open(page);
  await locate(page);
  await expect(page.locator('#results-title')).toHaveText('6 distributori entro 5 km');
  await expect(page.locator('.best h3')).toHaveText('Q8, Via Botticelli 179, Torino');
  await expect(page.getByText('Il più economico in zona')).toBeVisible();
  const rows = page.locator('.row-name');
  await expect(rows.first()).toHaveText('Pompa bianca, Strada Settimo 34, Torino');
  await expect(page.locator('.delta').first()).toHaveText('stesso prezzo');
  await expect(page.getByText('prezzo del 21 novembre')).toBeVisible();
});

test('a row opens its details with directions', async ({ page }) => {
  await open(page);
  await locate(page);
  const row = page.locator('.row-button').nth(1);
  await expect(row).toHaveAttribute('aria-expanded', 'false');
  await row.click();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  const details = page.locator('.row--open .row-details');
  await expect(details).toContainText('Prezzo comunicato il 29 novembre');
  await expect(details.getByRole('link', { name: 'Indicazioni stradali' })).toHaveAttribute('href', /45\.081,7\.698/);
});

test('a wider radius reaches the next town', async ({ page }) => {
  await open(page);
  await locate(page);
  await page.getByText('10 km', { exact: true }).click();
  await expect(page.locator('#results-title')).toHaveText('7 distributori entro 10 km');
  await expect(page.locator('.best h3')).toHaveText('Ip, Via Roma 2, Moncalieri');
});

test('town search, validation and empty results', async ({ page }) => {
  await open(page);
  await page.getByLabel('Oppure cerca un comune').fill('Atlantide');
  await page.getByRole('button', { name: 'Cerca' }).click();
  await expect(page.getByText(/Non troviamo distributori a “Atlantide”/)).toBeVisible();
  await page.getByLabel('Oppure cerca un comune').fill('torino');
  await page.getByRole('button', { name: 'Cerca' }).click();
  await expect(page.locator('.place-label')).toHaveText('Torino');
  await page.getByText('Metano', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nessun distributore entro 5 km' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cerca entro 10 km' })).toBeVisible();
});

test('the fuel choice survives a reload', async ({ page }) => {
  await open(page);
  await page.getByText('Gasolio', { exact: true }).click();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Gasolio' })).toBeChecked();
});

test('denied location suggests the town search', async ({ browser }) => {
  const context = await browser.newContext({ permissions: [] });
  const page = await context.newPage();
  await open(page);
  await page.getByRole('button', { name: 'Usa la mia posizione' }).click();
  await expect(page.getByRole('alert')).toContainText('permesso di posizione');
  await context.close();
});

test('prices that fail to load can be retried', async ({ page }) => {
  let fail = true;
  await page.route('**/data/stations.json', (route) =>
    fail ? route.abort() : route.fulfill({ body: fixture, contentType: 'application/json' }),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'I prezzi non si sono caricati' })).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Riprova' }).click();
  await expect(page.getByRole('heading', { name: 'Scegli dove cercare' })).toBeVisible();
});

test('the map loads only after consent and stays in sync with the list', async ({ page }) => {
  const tileRequests: string[] = [];
  page.on('request', (r) => r.url().includes('openfreemap') && tileRequests.push(r.url()));
  await open(page);
  await locate(page);
  if (!isWide(page)) await page.getByText('Mappa', { exact: true }).click();
  expect(tileRequests).toHaveLength(0);
  await page.getByRole('button', { name: 'Mostra la mappa' }).click();
  await expect(page.locator('.pn-pin')).toHaveCount(6);
  await expect(page.locator('.pn-pin--best')).toHaveCount(2);
  await page.locator('.pn-pin:not(.pn-pin--best)').first().click();
  await expect(page.locator('.pn-pin--selected')).toHaveCount(1);
  await page.reload();
  await locate(page);
  if (!isWide(page)) await page.getByText('Mappa', { exact: true }).click();
  await expect(page.locator('.pn-pin').first()).toBeVisible();

  // Turning the map off and on again draws a fresh map, not an empty box.
  await page.getByRole('button', { name: 'Non usare la mappa' }).click();
  await expect(page.locator('.pn-pin')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mostra la mappa' }).click();
  await expect(page.locator('.pn-pin')).toHaveCount(6);
  await expect(page.locator('.pn-pin').first()).toBeVisible();
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
});

test('no accessibility violations, light and dark', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await open(page);
    await locate(page);
    await page.locator('.row-button').first().click();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  }
});

test('privacy page opens from a deep link', async ({ page }) => {
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'La mappa' })).toBeVisible();
});

test('only the list scrolls, the page stays still', async ({ page }) => {
  await open(page);
  await page.route('**/data/stations.json', async (route) => {
    // Enough stations to overflow any screen.
    const data = JSON.parse(fixture);
    data.stations = Array.from({ length: 60 }, (_, i) => [100 + i, 'Esso', `VIA ${i}`, 'TORINO', 'TO', 0, 4507000 + i * 10, 768700, [0, 1850 + i, 0]]);
    await route.fulfill({ body: JSON.stringify(data), contentType: 'application/json' });
  });
  await page.reload();
  await locate(page);
  const scroller = page.locator('.scroller');
  const overflow = await page.evaluate(() => ({
    page: document.documentElement.scrollHeight > window.innerHeight,
    main: document.querySelector('main')!.scrollHeight > document.querySelector('main')!.clientHeight + 1,
  }));
  expect(overflow).toEqual({ page: false, main: false });
  expect(await scroller.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true);
  await scroller.evaluate((e) => (e.scrollTop = e.scrollHeight));
  await expect(page.locator('#results-title')).toBeInViewport();
});

test('moving the map shows the prices of the area on screen', async ({ page }) => {
  await open(page);
  await locate(page);
  if (!isWide(page)) await page.getByText('Mappa', { exact: true }).click();
  await page.getByRole('button', { name: 'Mostra la mappa' }).click();
  await expect(page.locator('.pn-pin')).toHaveCount(6);

  // Zooming out brings Moncalieri, 8 km away, into view.
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await expect(page.locator('#results-title')).toHaveText('7 distributori nella zona della mappa');
  await expect(page.locator('.pn-pin')).toHaveCount(7);

  // Dragging far away leaves no station on screen.
  const map = page.locator('.maplibregl-canvas');
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + 10, { steps: 8 });
  await page.mouse.move(box.x + 5, box.y + 5, { steps: 2 });
  await page.mouse.up();
  await expect(page.locator('#results-title')).not.toHaveText('7 distributori nella zona della mappa');
  await expect(page.locator('#results-title')).toContainText('zona della mappa');

  await page.getByRole('button', { name: /Torna (vicino a te|alla ricerca)/ }).click();
  await expect(page.locator('#results-title')).toHaveText('6 distributori entro 5 km');
});
