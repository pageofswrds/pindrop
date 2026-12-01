// Only presentation is customized. Exact owns the map projection, controls and tab routes.
export function element(e) {
  if (e.hatch !== 'pindrop-style' || document.getElementById('pindrop-theme')) return;
  const style = document.createElement('style');
  style.id = 'pindrop-theme';
  style.textContent = `
    #exact-root { --paper: #fff; --ink: #16181c; --muted: #565b63; --line: #dce0e5; --glass: rgb(251 252 254 / 75%); --tab-fill: rgb(52 104 235 / 12%); --tab-ink: #204fbd; --selected: rgb(27 34 45 / 8%); font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    #exact-root [role=tabpanel] { inset: 0 !important; }
    #exact-root #pindrop-tabs {
      position: absolute; inset: auto auto max(18px, env(safe-area-inset-bottom)) 50%;
      transform: translateX(-50%); z-index: 5; box-sizing: border-box;
      display: flex; flex-direction: row; align-items: stretch;
      width: min(92%, max(200px, 12.5rem)); height: auto; min-height: 0; padding: 4px; gap: 2px;
      border: 1px solid rgb(255 255 255 / 74%); border-radius: 999px;
      background: var(--glass); backdrop-filter: blur(18px) saturate(130%); -webkit-backdrop-filter: blur(18px) saturate(130%);
      box-shadow: inset 0 1px 0 #ffffff50, 0 3px 14px #18203824, 0 0 0 1px #15191d15;
    }
    #exact-root #pindrop-tabs > [role=tab] {
      appearance: none; box-sizing: border-box; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 0.125rem;
      flex: 1 1 0; height: auto; min-width: 0; min-height: 46px; margin: 0; padding: 0.3125rem 0.25rem;
      border: 0; border-radius: 999px; corner-shape: round; background: transparent; box-shadow: none;
      color: var(--muted);
      font-family: inherit; font-weight: 600; font-size: 0.75rem; line-height: 1.2;
    }
    #exact-root #pindrop-tabs > [role=tab]::before, #exact-root #pindrop-tabs > [role=tab]::after { display: none; }
    #exact-root #pindrop-tabs > [role=tab] > img { width: 1.25rem; height: 1.25rem; margin: 0; }
    #exact-root #pindrop-tabs > [role=tab] > [data-exact-text] { margin: 0; font: inherit; }
    #exact-root #pindrop-tabs > [role=tab][aria-selected=true] { background: var(--tab-fill); color: var(--tab-ink); }
    #exact-root #pindrop-tabs > [role=tab]:focus-visible { outline: 2px solid var(--tab-ink); outline-offset: -2px; }
    #exact-root .exact-map .tile { filter: saturate(.15) contrast(.78) brightness(1.15); }
    #exact-root .exact-map .marker { display: grid; place-items: center; width: 44px; height: 44px; transform: translate(-50%, -50%); border-radius: 50%; color: #3468eb; }
    #exact-root .exact-map .marker svg { display: none; }
    #exact-root .exact-map .marker::before, #exact-root .exact-map .marker::after { content: ""; position: absolute; border-radius: 50%; }
    #exact-root .exact-map .marker::before { inset: 2px; background: radial-gradient(circle, #4276ff52, #4276ff20 60%, #4276ff00 74%); animation: pindrop-pulse 2.8s ease-in-out infinite; }
    #exact-root .exact-map .marker::after { width: 13px; height: 13px; border: 2px solid white; background: #3468eb; box-shadow: 0 0 0 1px #3468eb59, 0 1px 4px #17295e42; }
    #exact-root .exact-map .marker .label { display: none; top: 91%; color: var(--ink); background: var(--paper); padding: 4px 8px; border-radius: 6px; text-shadow: none; box-shadow: 0 1px 6px #13182722; }
    #exact-root .exact-map .marker:is(:focus-visible,[aria-pressed=true]) .label { display: block; }
    #exact-root .exact-map .marker:is(:focus-visible,[aria-pressed=true]) { z-index: 1; }
    #exact-root .exact-map .zoom { left: 14px; bottom: 24px; border-radius: 12px; }
    #exact-root .exact-map .credit { font-size: 10px; }
    #map-heading, #map-signin, #empty-map { background: var(--glass); color: var(--ink); backdrop-filter: blur(15px); box-shadow: 0 2px 10px #15191d12; }
    #map-heading { padding: 9px 14px; }
    #map-signin, #empty-map { border-radius: 12px; margin-top: 6px; padding: 8px 12px; }
    #settings-sheet { margin-inline: auto; color: var(--ink); }
    #settings-sheet > div + div { border-top: 1px solid var(--line); padding-top: 18px; }
    #settings-sheet button, #settings-sheet input { min-height: 44px; border-radius: 10px; }
    #settings-sheet button { color: var(--ink); }
    #settings-sheet button:not(:disabled):hover { background: var(--selected); }
    @keyframes pindrop-pulse { 0%, 100% { transform: scale(.86); opacity: .65; } 50% { transform: scale(1.12); opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { #exact-root .exact-map .marker::before { animation: none; } }
    @media (prefers-color-scheme: dark) { #exact-root { --paper: #17191e; --ink: #f0f1f3; --muted: #bec1c8; --line: #35383e; --glass: rgb(26 29 35 / 82%); --tab-fill: rgb(131 170 255 / 19%); --tab-ink: #b6ceff; --selected: rgb(255 255 255 / 12%); } #exact-root #pindrop-tabs { border-color: #ffffff36; } }
  `;
  document.head.append(style);
}
