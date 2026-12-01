import type { Answer, Sources, Store } from './app.contract.d.ts';

const origin = 'http://127.0.0.1:4418';
export const grants = `net.fetch ${origin}\nauth.session ${origin}\nauth.callback dev.pindrop.demo:/oauth\nsecret.keep pindrop-jera\nsecret.keep pindrop-local\nsecret.keep pindrop-login\ndevice.geolocation locationPurpose`;

const localDemo = new URL(origin).protocol === 'http:' && new URL(origin).hostname === '127.0.0.1';
const jeraDemo = new URL(origin).origin === 'https://snapback.jera.ink';
const agents = ['tycho', 'kepler', 'ariadne'];
const key = localDemo ? 'pindrop-local' : 'pindrop-jera';
type Handoff = { verifier: string; state: string; challenge: string };
async function prepareHandoff(store: Store) {
  const verifier = random();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  store.set('pindrop-login', JSON.stringify({verifier, state:random(), challenge:encode(new Uint8Array(digest))}));
}
type Login = { principal: string; token?: string; label?: string; expiresAt?: number };
type Position = { owner: string; label: string; latitudeE6: number; longitudeE6: number };
function current(store: Store): Login | null {
  if (!localDemo && !jeraDemo) return null;
  const raw = store.get(key);
  if (!raw) return null;
  const login = JSON.parse(raw) as Login;
  if (localDemo && !agents.includes(login.principal)) return null;
  return login;
}
function random() {
  return encode(crypto.getRandomValues(new Uint8Array(32)));
}
function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function call(path: string, body: unknown, login?: Login) {
  if (!localDemo && !jeraDemo) throw new Error('Unconfigured Pindrop backend');
  const headers: Record<string,string> = {'content-type':'application/json'};
  if (login && localDemo) headers['x-snapback-persona'] = login.principal;
  else if (login?.token) headers.authorization = 'Bearer ' + login.token;
  const response = await fetch(origin + path, {method:'POST', headers, body:JSON.stringify(body), exactTimeout:10000});
  const result = await response.json();
  if (!response.ok || result.denied || result.ok === false || result.state === 'failed') {
    throw new Error(result.denied?.code || result.why?.code || 'Request failed');
  }
  return result;
}
async function membership(login: Login) {
  return (await call('/q/pindrop.pindropDevices', {args:{}}, login)).data as Position[];
}
function message(error: unknown) {
  const code = error instanceof Error ? error.message : '';
  if (code.includes('NOT_IN_ROOM')) return 'This account has not been added to the demo room.';
  if (code === 'UNKNOWN_HANDLE') return 'Use tycho.jera.ink, kepler.jera.ink, or ariadne.jera.ink in this local preview.';
  if (code.includes('E_AUTH')) return 'Sign in again to reconnect your account.';
  return 'Could not reach the demo room. Check the connection and try again.';
}
const sources: Sources = {
  sessionInfo: async ([], store) => {
    const login = current(store);
    if (!localDemo && (!login || !login.expiresAt || login.expiresAt <= Date.now())) {
      store.forget(key);
      if (!store.get('pindrop-login')) await prepareHandoff(store);
      return {actor:'',label:'',localDemo};
    }
    return {actor:login?.principal || '',label:login?.label || login?.principal || '',localDemo};
  },
  joinRoom: async ([name], store) => {
    try {
      let login: Login;
      if (localDemo) {
        const principal = name.trim().toLowerCase().replace(/^@/, '').replace(/\.jera\.ink$/, '');
        if (!['tycho', 'kepler', 'ariadne'].includes(principal)) throw new Error('UNKNOWN_HANDLE');
        login = {principal};
      } else {
        const pending = store.get('pindrop-login');
        if (!jeraDemo || !pending) throw new Error('E_AUTH');
        const {verifier,state,challenge}: Handoff = JSON.parse(pending);
        store.forget('pindrop-login');
        const callback = authCallback();
        const input = name.trim().replace(/^@/, '').toLowerCase();
        const handle = agents.includes(input) ? input + '.jera.ink' : input;
        const url = origin + '/oauth/start?handle=' + encodeURIComponent(handle) + '&state=' + state + '&challenge=' + challenge + '&callback=' + encodeURIComponent(callback);
        const back = new URL(await openAuthSession(url, {callback, state}));
        if (back.searchParams.get('state') !== state || !back.searchParams.get('code')) throw new Error('E_AUTH');
        const {session} = await call('/oauth/exchange',{state, verifier, code:back.searchParams.get('code')});
        if (session?.kind !== 'account' || !session.token || !/^did:(plc|web):/.test(session.principal)) throw new Error('E_AUTH');
        login = session;
      }
      const {data} = await call('/q/pindrop.pindropIdentity', {args:{}}, login);
      if (data.account !== (localDemo ? 'dev:' + login.principal : login.principal)) throw new Error('E_AUTH');
      login.label = data.label;
      store.set(key, JSON.stringify(login));
      return {actor:login.principal,message:''};
    } catch (error) { if (!localDemo) await prepareHandoff(store); return {actor:'',message:message(error)}; }
  },
  leaveRoom: async ([], store) => {
    const login = current(store);
    store.forget(key);
    if (login?.token) {
      try { await call('/auth/logout', {}, login); }
      catch { return {actor:'',message:'Signed out here. The server could not confirm revocation.'}; }
    }
    return {actor:'',message:''};
  },
  roomView: async ([actor], store) => {
    const login = current(store);
    if (!login || login.principal !== actor) return {dots:[],payload:'[]',message:''};
    try {
      const positions = await membership(login);
      return {payload:JSON.stringify(positions),dots:positions.map(p => ({id:p.owner,title:p.label,lat:p.latitudeE6/1e6,lon:p.longitudeE6/1e6})),message:''};
    } catch (error) { return {dots:[],payload:'[]',message:message(error)}; }
  },
  publishDot: async ([actor,lat,lon,gps], store) => {
    const login = current(store);
    if (!login || actor !== login.principal) return {actor:'',message:'Join the room first.'};
    try {
      await call('/m/pindrop.pindropReport', {id:random(),args:{latitudeE6:Math.round(lat*1e6),longitudeE6:Math.round(lon*1e6),origin:gps?'device':'preview'}},login);
      return {actor,message:''};
    } catch (error) { return {actor,message:message(error)}; }
  }
};
export const answer: Answer = (source, args, store, storage, native) => sources[source](args,store,storage,native);
