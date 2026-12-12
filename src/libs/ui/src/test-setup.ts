// happy-dom ainda não implementa a Popover API; os overlays (F4) usam estes stubs nos testes.
const proto = HTMLElement.prototype as HTMLElement & Record<string, unknown>;

if (typeof proto['showPopover'] !== 'function') {
  proto['showPopover'] = function (this: HTMLElement) {
    this.setAttribute('data-popover-open', '');
  };
  proto['hidePopover'] = function (this: HTMLElement) {
    this.removeAttribute('data-popover-open');
  };
  proto['togglePopover'] = function (this: HTMLElement) {
    return this.toggleAttribute('data-popover-open');
  };
}

// Node 25+ tem um localStorage/sessionStorage global próprio, que sem --localstorage-file vale undefined
// e encobre o do happy-dom. Nesse caso, instala o Storage do happy-dom no lugar.
for (const key of ['localStorage', 'sessionStorage'] as const) {
  if (!globalThis[key]) {
    Object.defineProperty(globalThis, key, { value: new Storage(), configurable: true, writable: true });
  }
}
