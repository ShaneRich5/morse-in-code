/** Where text typed before a reload is kept, for this tab only. */
export const RESCUED = 'morse-in-code:rescued';

/**
 * Runs before anything else on the page, so it can't rely on anything else.
 *
 * If one of the app's files doesn't arrive, the page is drawn but nothing on it
 * works. This tries again, up to three times with longer waits, at an address
 * that skips past GitHub's cache in case the page itself is out of date. After
 * that it says so.
 */
export const RECOVER = `(function () {
  var TRIES = 'morse-in-code:tries';
  var trying = false;
  if (/[?&]fresh=/.test(location.search)) {
    history.replaceState(null, '', location.pathname + location.hash);
  }
  addEventListener('error', function (event) {
    var file = event.target && (event.target.src || event.target.href);
    if (trying || !file || String(file).indexOf('/_next/') < 0) return;
    if ('optional' in document.documentElement.dataset) return;
    trying = true;
    try {
      var last = JSON.parse(sessionStorage.getItem(TRIES)) || { count: 0, at: 0 };
      var count = Date.now() - last.at < 60000 ? last.count : 0;
      if (count < 3) {
        sessionStorage.setItem(TRIES, JSON.stringify({ count: count + 1, at: Date.now() }));
        setTimeout(function () {
          var field = document.querySelector('textarea');
          if (field && field.value) sessionStorage.setItem('${RESCUED}', field.value);
          location.replace(location.pathname + '?fresh=' + Date.now() + location.hash);
        }, 500 + count * 2500);
        return;
      }
    } catch (blocked) {}
    document.documentElement.setAttribute('data-stuck', '');
  }, true);
})();`;
