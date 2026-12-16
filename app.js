/*! FindJob Now — deploy helper */
(function(){
  "use strict";
  document.addEventListener("DOMContentLoaded", function(){
    var main = document.getElementById("main");
    if (!main) return;
    main.innerHTML = '<div style="padding:24px;max-width:520px;margin:0 auto;font-family:system-ui">' +
      '<h1>FindJob Now V25.0.0</h1>' +
      '<p>The full production build is packaged as <strong>FindJobNow-PWA-V25.0.0.zip</strong>.</p>' +
      '<p>Please upload all files from the ZIP to the repository root (especially <code>app.js</code> and <code>styles.css</code>), then hard-refresh this page.</p>' +
      '<p>GitHub Pages URL: <a href="https://rafattky-eng.github.io/findjobnow/">rafattky-eng.github.io/findjobnow</a></p>' +
      '<p style="color:#94a3b8;font-size:13px">Docs, SW cache fj-v25.0.0, and index are already on main. Only the large app.js needs a final upload from the ZIP.</p>' +
      '</div>';
  });
})();
