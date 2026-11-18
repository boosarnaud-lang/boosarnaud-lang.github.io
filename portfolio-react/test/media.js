// Loading this module must not touch `window`: test/setup.js imports it in node-environment files too.

const DEFAULTS = { dark: false, reduce: false, minWidth1120: false };

let state = { ...DEFAULTS };
let lists = [];

function evaluate(query) {
  if (query.includes('prefers-color-scheme: dark')) return state.dark;
  if (query.includes('prefers-reduced-motion: reduce')) return state.reduce;
  if (query.includes('min-width: 1120px')) return state.minWidth1120;
  return false;
}

function createList(query) {
  const listeners = new Set();
  const list = {
    media: query,
    matches: evaluate(query),
    onchange: null,
    addEventListener(type, listener) {
      if (type === 'change') listeners.add(listener);
    },
    removeEventListener(type, listener) {
      if (type === 'change') listeners.delete(listener);
    },
    addListener(listener) {
      listeners.add(listener);
    },
    removeListener(listener) {
      listeners.delete(listener);
    },
    dispatchEvent(event) {
      for (const listener of [...listeners]) listener(event);
      if (typeof list.onchange === 'function') list.onchange(event);
      return true;
    },
  };
  return list;
}

export function installMedia(win) {
  state = { ...DEFAULTS };
  lists = [];
  win.matchMedia = (query) => {
    const list = createList(query);
    lists.push(list);
    return list;
  };
}

export function setMedia(values) {
  state = { ...state, ...values };
  for (const list of lists) {
    const matches = evaluate(list.media);
    if (matches === list.matches) continue;
    list.matches = matches;
    list.dispatchEvent({ type: 'change', matches, media: list.media });
  }
}
