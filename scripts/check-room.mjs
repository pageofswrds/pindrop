// A real browser per simulator identity. The location override uses Chromium's device API.
import assert from 'node:assert/strict';
import { chromium } from '../.exact/checkout/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true});
const url = 'http://127.0.0.1:4328';
const backend = 'http://127.0.0.1:4418';
async function positions() {
  const response = await fetch(backend + '/q/pindrop.pindropDevices', {
    method:'POST',headers:{'content-type':'application/json','x-snapback-persona':'alice'},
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
async function join(name, record = false) {
  const context = await browser.newContext({viewport:{width:412,height:750},permissions:['geolocation'],
    geolocation:{latitude:37.791,longitude:-122.401}, ...(record && process.env.RECORD_DIR ? {recordVideo:{dir:process.env.RECORD_DIR,size:{width:412,height:750}}} : {})});
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('button',{name,exact:true}).click();
  await page.getByRole('button',{name:'Move me'}).waitFor();
  return {context,page};
}
try {
  const alice = await join('Alice', true);
  const bob = await join('Bob');
  await alice.page.getByText('2 active',{exact:true}).waitFor();
  const casey = await join('Casey');
  await alice.page.getByText('3 active',{exact:true}).waitFor();
  await casey.page.getByRole('button',{name:'Move me'}).click();
  await waitFor(async () => (await positions()).some(p => p.label === 'Casey' && p.latitudeE6 === 37795500), 'Casey did not move');
  await casey.page.getByRole('button',{name:'Use device location'}).click();
  await waitFor(async () => (await positions()).some(p => p.label === 'Casey' && p.origin === 'device' && p.latitudeE6 === 37791000), 'GPS fix was not published');
  await casey.context.setGeolocation({latitude:37.808,longitude:-122.41});
  await waitFor(async () => (await positions()).some(p => p.label === 'Casey' && p.latitudeE6 === 37808000), 'Second GPS fix was not published');
  await alice.page.waitForTimeout(3500);
  if (process.env.PINDROP_SCREENSHOT) await alice.page.screenshot({path:process.env.PINDROP_SCREENSHOT});
  await casey.context.close();
  await alice.page.getByText('2 active',{exact:true}).waitFor({timeout:30000});
  const remaining = await positions();
  assert.deepEqual(remaining.map(p => p.label).sort(), ['Alice','Bob']);
  await bob.context.close();
  await alice.context.close();
  console.log('Passed: three participants, independent move, two device fixes and expiry.');
} finally { await browser.close(); }
