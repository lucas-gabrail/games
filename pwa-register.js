(function () {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;

  var script = document.currentScript;
  var src = script && script.src ? script.src : location.href;
  var root = src.slice(0, src.lastIndexOf("/") + 1);

  window.addEventListener("load", function () {
    navigator.serviceWorker.register(root + "sw.js", { scope: root }).catch(function () {
      // PWA support is best-effort; the games still work normally without it.
    });
  });
})();
