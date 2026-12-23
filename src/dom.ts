type Anak = Node | string | null | undefined | false;
type Atr = Record<string, unknown>;
/** Pembuat elemen kecil: h('button', { class: 'x', onclick: f }, 'teks') */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, atr: Atr = {}, ...anak: Anak[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  pasangAtr(e, atr);
  e.append(...(anak.filter(Boolean) as (Node | string)[]));
  return e;
}
export function s(tag: string, atr: Atr = {}, ...anak: Anak[]): SVGElement {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  pasangAtr(e, atr);
  e.append(...(anak.filter(Boolean) as (Node | string)[]));
  return e;
}
function pasangAtr(e: Element, atr: Atr) {
  for (const [k, v] of Object.entries(atr)) {
    if (v === undefined || v === null) continue;
    if (k.startsWith('aria-')) { e.setAttribute(k, String(v)); continue; }
    if (v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
}
