/* Anime Kingdom's installable app enhancement. Existing store remains the source of truth. */
(() => {
  'use strict';
  if (window.__akAppLoaded) return;
  window.__akAppLoaded = true;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const appMode = standalone || new URLSearchParams(location.search).get('app-preview') === '1';
  const addLink = (rel, href, extra = {}) => {
    if (document.querySelector(rel === 'stylesheet' ? 'link[href^="/ak-app.css"]' : `link[rel="${rel}"]`)) return;
    Object.assign(document.head.appendChild(document.createElement('link')), {rel, href, ...extra});
  };
  addLink('manifest', '/manifest.webmanifest');
  addLink('apple-touch-icon', '/ak-app-icon-192.png');
  addLink('stylesheet', '/ak-app.css?v=1');
  if (!document.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
    const m = document.createElement('meta'); m.name = 'apple-mobile-web-app-capable'; m.content = 'yes'; document.head.append(m);
  }
  const init = () => {
    document.documentElement.classList.toggle('ak-installed-app', appMode);
    const status = document.createElement('div');
    status.id = 'ak-connection-status'; status.setAttribute('role', 'status'); status.hidden = true;
    status.textContent = 'You’re offline. Reconnect to check availability and place orders.';
    document.body.append(status);
    const online = () => { status.hidden = navigator.onLine; };
    addEventListener('online', online); addEventListener('offline', online); online();
    if (appMode && document.querySelector('.app-container')) {
      const nav = document.createElement('nav'); nav.className = 'ak-app-nav'; nav.setAttribute('aria-label', 'App navigation');
      const entries = [ ['/', 'Home', '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>'], ['/shop.html', 'Shop', '<path d="M4 7h16v14H4zM8 7V5a4 4 0 0 1 8 0v2"/>'], ['/wishlist.html', 'Saved', '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>'], ['#cart', 'Cart', '<path d="M2 3h3l3 13h11l3-9H6"/><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>'], ['/customer-account.html', 'Account', '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'] ];
      for (const [href, label, icon] of entries) {
        const a = document.createElement('a'); a.href = href;
        a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">${icon}</svg><span>${label}</span>`;
        const view = {'/': 'home', '/shop.html': 'shop', '/wishlist.html': 'wishlist'}[href];
        if (view) a.addEventListener('click', e => { if (typeof window.go === 'function') { e.preventDefault(); window.go(view); } });
        if (href === '#cart') a.addEventListener('click', e => { if (typeof window.openCart === 'function') { e.preventDefault(); window.openCart(); } });
        nav.append(a);
      }
      document.body.append(nav);
      const mark = () => nav.querySelectorAll('a').forEach(a => {
        if (a.getAttribute('href') !== '#cart' && a.pathname === location.pathname) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      }); mark(); addEventListener('popstate', mark);
      document.addEventListener('click', () => setTimeout(mark, 30));
    }
    let installEvent;
    const installButtons = () => document.querySelectorAll('[data-ak-install]').forEach(b => { b.hidden = !installEvent || standalone; });
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; installButtons(); });
    document.addEventListener('click', async e => {
      const button = e.target.closest('[data-ak-install]'); if (!button || !installEvent) return;
      const pending = installEvent; installEvent = null; installButtons();
      try { await pending.prompt(); await pending.userChoice; } catch { /* Manual install instructions remain visible. */ }
    });
    addEventListener('appinstalled', () => {
      installEvent = null; installButtons();
      document.querySelectorAll('[data-ak-installed]').forEach(e => { e.hidden = false; });
    });
    if (standalone) document.querySelectorAll('[data-ak-installed]').forEach(e => { e.hidden = false; });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.getRegistration('/').then(existing => {
        const worker = existing?.active || existing?.waiting || existing?.installing;
        if (worker && new URL(worker.scriptURL).pathname !== '/ak-sw.js') return;
        return navigator.serviceWorker.register('/ak-sw.js', {scope: '/', updateViaCache: 'none'});
      }).catch(() => { /* Shopping does not depend on service worker availability. */ });
    }
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init, {once: true}) : init();
})();
