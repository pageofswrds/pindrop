// A real browser per simulator identity. The location override uses Chromium's device API.
import assert from 'node:assert/strict';
import { chromium } from '../.exact/checkout/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true});
const url = process.env.PINDROP_URL || 'http://127.0.0.1:4328';
const backend = process.env.PINDROP_BACKEND || 'http://127.0.0.1:4418';
async function positions() {
  const response = await fetch(backend + '/q/pindrop.pindropDevices', {
    method:'POST',headers:{'content-type':'application/json','x-snapback-persona':'tycho'},
    body:JSON.stringify({args:{}})
  });
  const result = await response.json();
  assert.ok(Array.isArray(result.data), JSON.stringify(result));
  return result.data;
}
async function waitFor(check, description, timeout = 15000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(description);
}
// Locate the tile under the centre of the rendered map, independently of the app's state.
async function expectMapCentre(page, latitude, longitude, zoom) {
  const scale = 2 ** zoom;
  const x = (longitude + 180) / 360 * scale;
  const y = (1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * scale;
  const tile = page.locator(`.exact-map img.tile[src$="/${zoom}/${Math.floor(x)}/${Math.floor(y)}.png"]`).first();
  await tile.waitFor({state:'attached'});
  await waitFor(async () => {
    const bounds = await page.locator('.exact-map').boundingBox();
    const image = await tile.boundingBox();
    return bounds && image
      && Math.abs(image.x + (x % 1) * image.width - (bounds.x + bounds.width / 2)) < 2
      && Math.abs(image.y + (y % 1) * image.height - (bounds.y + bounds.height / 2)) < 2;
  }, 'Map did not centre on the requested coordinates');
}
async function checkTabBar(page) {
  const bar = await page.getByRole('tablist').boundingBox();
  const items = await page.getByRole('tab').evaluateAll(tabs => tabs.map(tab => {
    const {top, bottom, height} = tab.getBoundingClientRect();
    return {top, bottom, height, fill:getComputedStyle(tab).backgroundColor};
  }));
  assert.equal(items.length, 2);
  assert.ok(items.every(tab => tab.top >= bar.y && tab.bottom <= bar.y + bar.height && tab.height >= 44),
    'Both tab targets must fit inside the glass bar');
  assert.notEqual(items[0].fill, items[1].fill, 'The selected tab needs a visible fill');
}
async function join(name, location, record = false) {
  const context = await browser.newContext({viewport:{width:412,height:750},permissions:['geolocation'],
    ...(record && process.env.RECORD_DIR ? {recordVideo:{dir:process.env.RECORD_DIR,size:{width:412,height:750}}} : {})});
  await context.setGeolocation(location);
  const page = await context.newPage();
  await page.goto(url);
  await expectMapCentre(page, 47.6062, -122.3321, 11);
  await checkTabBar(page);
  await page.getByRole('tab', {name:'Settings'}).click();
  await page.getByRole('textbox', {name:'ATProto handle'}).fill(name);
  await checkTabBar(page);
  await page.getByRole('button', {name:'Sign in',exact:true}).click();
  await page.getByTestId('identity').filter({hasText:'@'+name}).waitFor();
  assert.ok(!(await positions()).some(p => p.label === '@'+name), 'Sign-in must not publish a location');
  await page.getByRole('button', {name:'Use device location'}).click();
  if (location) {
    await waitFor(() => hasFix(name, location), 'First device fix missing for '+name);
    await page.getByRole('tab', {name:'Map',exact:true}).click();
    await expectMapCentre(page, location.latitude, location.longitude, 13);
  }
  return {context,page};
}
async function hasFix(name, {latitude, longitude}) {
  return (await positions()).some(p => p.label === '@'+name && p.origin === 'device'
    && p.latitudeE6 === Math.round(latitude*1e6) && p.longitudeE6 === Math.round(longitude*1e6));
}
try {
  const tycho = await join('tycho.jera.ink', {latitude:37.7955, longitude:-122.3937}, true);
  const kepler = await join('kepler.jera.ink', {latitude:37.8024, longitude:-122.4058});
  await tycho.page.getByText('2 live',{exact:true}).waitFor();
  const ariadne = await join('ariadne.jera.ink', null);
  await ariadne.page.getByRole('tab',{name:'Map',exact:true}).click();
  await ariadne.page.getByText('2 live',{exact:true}).waitFor();
  await expectMapCentre(ariadne.page, 47.6062, -122.3321, 11);
  await ariadne.page.waitForTimeout(3500);
  assert.equal((await positions()).length, 2, 'An unavailable device fix must not create a dot');
  const first = {latitude:37.791,longitude:-122.401};
  await ariadne.context.setGeolocation(first);
  await waitFor(() => hasFix('ariadne.jera.ink', first), 'First external GPS change was not published');
  await expectMapCentre(ariadne.page, first.latitude, first.longitude, 13);
  await tycho.page.getByText('3 live',{exact:true}).waitFor();
  const dot = tycho.page.getByRole('button',{name:'@ariadne.jera.ink',exact:true});
  await dot.click();
  const firstTop = await dot.evaluate(el => el.style.top);
  const second = {latitude:37.808,longitude:-122.41};
  await ariadne.context.setGeolocation(second);
  await waitFor(() => hasFix('ariadne.jera.ink', second), 'Second external GPS change was not published');
  await waitFor(async () => await dot.evaluate(el => el.style.top) !== firstTop, 'Peer map did not move the dot');
  if (process.env.PINDROP_SCREENSHOT) await tycho.page.screenshot({path:process.env.PINDROP_SCREENSHOT});
  await ariadne.page.getByRole('tab',{name:'Settings'}).click();
  await ariadne.page.getByRole('button',{name:'Pause broadcast'}).click();
  await ariadne.page.getByText('Paused',{exact:true}).waitFor();
  await tycho.page.getByText('2 live',{exact:true}).waitFor({timeout:30000});
  const remaining = await positions();
  assert.deepEqual(remaining.map(p => p.label).sort(), ['@kepler.jera.ink','@tycho.jera.ink']);
  await ariadne.context.close();
  await kepler.context.close();
  await tycho.context.close();
  console.log('Passed: three GPS-only clients, no dot before a fix, external movement and expiry.');
} finally { await browser.close(); }
