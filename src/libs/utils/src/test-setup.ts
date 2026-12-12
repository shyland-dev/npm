// Node 25+ tem um localStorage/sessionStorage global próprio, que sem --localstorage-file vale undefined
// e encobre o do happy-dom. Nesse caso, instala o Storage do happy-dom no lugar.
for (const key of ['localStorage', 'sessionStorage'] as const) {
  if (!globalThis[key]) {
    Object.defineProperty(globalThis, key, { value: new Storage(), configurable: true, writable: true });
  }
}
