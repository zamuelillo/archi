/* Inyectado en cada página de la aplicación Android. La web descarga ficheros con <a download> y un blob:
   el WebView no los guarda solo, así que se leen aquí y se pasan a Java, que los deja en Descargas. */
(function () {
  if (window.__verticeAndroid) return; window.__verticeAndroid = true;
  const guardable = h => /^(blob:|data:)/.test(h) || h.startsWith(location.origin + '/');
  /* La política de seguridad de la web no deja leer blob: con fetch: se guarda cada blob al crear su URL. */
  const blobs = new Map(), crearUrl = URL.createObjectURL, revocarUrl = URL.revokeObjectURL;
  URL.createObjectURL = function (o) { const u = crearUrl.call(URL, o); if (o instanceof Blob) blobs.set(u, o); return u; };
  URL.revokeObjectURL = function (u) { setTimeout(() => blobs.delete(u), 10000); return revocarUrl.call(URL, u); };
  const leer = href => blobs.has(href) ? Promise.resolve(blobs.get(href))
    : href.startsWith('data:') ? Promise.resolve(desdeData(href))
    : fetch(href).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); });
  function desdeData(h) {
    const coma = h.indexOf(','), cab = h.slice(5, coma), datos = h.slice(coma + 1), tipo = cab.split(';')[0] || 'application/octet-stream';
    const bytes = /;base64/.test(cab) ? Uint8Array.from(atob(datos), c => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(datos));
    return new Blob([bytes], { type: tipo });
  }
  function guardar(href, nombre) {
    leer(href)
      .then(b => new Promise((ok, mal) => { const f = new FileReader(); f.onload = () => ok([f.result, b.type]); f.onerror = mal; f.readAsDataURL(b); }))
      .then(([d, t]) => VerticeAndroid.guardar(String(d).slice(String(d).indexOf(',') + 1), nombre || 'descarga', t || 'application/octet-stream'))
      .catch(e => VerticeAndroid.error(String(e && e.message || e)));
  }
  const clic = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && guardable(this.href)) { guardar(this.href, this.getAttribute('download')); return; }
    return clic.call(this);
  };
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest && e.target.closest('a[download]');
    if (a && guardable(a.href)) { e.preventDefault(); guardar(a.href, a.getAttribute('download')); }
  }, true);
})();
