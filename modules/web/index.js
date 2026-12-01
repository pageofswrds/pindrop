// Only presentation is customized. Exact owns the map projection, controls and tab routes.
export function element(e) {
  if (e.hatch !== 'pindrop-style' || document.getElementById('pindrop-theme')) return;
  const style = document.createElement('style');
  style.id = 'pindrop-theme';
  style.textContent = `
    #exact-root { --paper: #fff; --ink: #16181c; --muted: #565b63; --line: #dce0e5; --glass: rgb(255 255 255 / 84%); --selected: rgb(27 34 45 / 8%); font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    #exact-root [role=tabpanel] { inset: 0 !important; }
    #exact-root [role=tablist] { position: absolute !important; inset: auto auto max(22px, env(safe-area-inset-bottom)) 50% !important; transform: translateX(-50%); display: flex !important; flex-direction: row !important; box-sizing: border-box; width: min(90vw, max(202px, 12.625rem)) !important; height: max(59px, 3.6875rem) !important; padding: 5px !important; gap: 2px; z-index: 5; border: 1px solid rgb(255 255 255 / 90%); border-radius: 32px; background: var(--glass); backdrop-filter: blur(18px) saturate(125%); -webkit-backdrop-filter: blur(18px) saturate(125%); box-shadow: 0 4px 20px #18203824, 0 0 0 1px #15191d17; }
    #exact-root [role=tab] { display: flex !important; flex: 1; flex-direction: column; justify-content: center; align-items: center; gap: 2px; height: 100%; min-height: 0; min-width: 0; border: 0; border-radius: 25px; padding: 0; color: var(--muted); font-size: 0.6875rem; font-weight: 600; }
    #exact-root [role=tab][aria-selected=true] { background: var(--selected); color: var(--ink); }
    #exact-root [role=tab]::after { display: none; }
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
    @media (prefers-color-scheme: dark) { #exact-root { --paper: #17191e; --ink: #f0f1f3; --muted: #bec1c8; --line: #35383e; --glass: rgb(26 29 35 / 87%); --selected: rgb(255 255 255 / 12%); } #exact-root [role=tablist] { border-color: #ffffff36; } }
  `;
  document.head.append(style);
}
