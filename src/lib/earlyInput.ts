/**
 * A page can be used before its scripts arrive, for example on a slow connection. React does not hear about a field that was
 * changed by then: the field shows the new value and the page keeps the old one. This tells React about each such field.
 * React compares a field with the last value it set itself, so the first value is put back before the new one is announced.
 */
export function replayEarlyInput(root: ParentNode = document) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  for (const el of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')) {
    if (el instanceof HTMLSelectElement) {
      const first = [...el.options].find((o) => o.defaultSelected); if (first && !first.selected) el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (el.type === 'checkbox' || el.type === 'radio') {
      // Of a group of radio buttons, only the one that is now chosen has news.
      if (el.checked !== el.defaultChecked && (el.type === 'checkbox' || el.checked)) { el.checked = el.defaultChecked; el.click(); }
    } else if (el.type !== 'file' && el.value !== el.defaultValue) {
      const now = el.value; el.value = el.defaultValue; setValue.call(el, now); el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}
