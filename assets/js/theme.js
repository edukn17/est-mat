/* Aplica el tema guardado ANTES de pintar (evita parpadeo). Cargar en <head>. */
(function () {
  let t = null;
  try {
    t = localStorage.getItem('em-theme');
  } catch (e) { /* sin almacenamiento: se usa el tema del sistema */ }
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    (document.head || document.documentElement).appendChild(meta);
  }
  if (t === 'light' || t === 'dark') {
    meta.content = t;
    document.documentElement.setAttribute('data-theme', t);
  } else {
    meta.content = 'light dark';
    document.documentElement.removeAttribute('data-theme');
  }
})();
