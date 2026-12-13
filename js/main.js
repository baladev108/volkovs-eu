(function () {
  "use strict";
  var cfg = window.SITE || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* contact config */
  var mailQuery = cfg.email ? "?subject=" + encodeURIComponent("B2B outbound") : "";
  function mailtoHref() { return "mailto:" + cfg.email + mailQuery; }
  $$("[data-email]").forEach(function (a) {
    a.href = mailtoHref();
    if (a.textContent.indexOf("@") > -1) a.textContent = cfg.email;
  });
  $$("[data-email-btn]").forEach(function (a) { a.href = mailtoHref(); });
  $$("[data-linkedin]").forEach(function (a) { a.href = cfg.linkedin; });

  /* copy email */
  $$("[data-copy]").forEach(function (b) {
    var label = b.textContent.trim(), copyTimer;
    if (!b.getAttribute("aria-live")) b.setAttribute("aria-live", "polite");
    b.addEventListener("click", function () {
      var done = function () {
        b.textContent = "Copied!";
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () { b.textContent = label; }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(cfg.email).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var t = document.createElement("textarea"); t.value = cfg.email; t.setAttribute("readonly", "");
        t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* clipboard unavailable */ }
        document.body.removeChild(t);
      }
    });
  });

  /* reveal on scroll */
  if (!reduce && "IntersectionObserver" in window) {
    var rv = $$(".sec-head, .bc, .plan li, .tl li, .cf, .dark, .callout__lane");
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; /* already visible: no fade, no flash */
      el.classList.add("rv"); ro.observe(el);
    });
  }

  /* Demo 1: method tabs + email highlight */
  var d1 = $("[data-demo1]");
  if (d1) {
    var mTabs = $$("[data-method-step]", d1), mSteps = $$(".method__steps .step", d1);
    var mLines = $$("[data-email-steps]", d1), mPanel = $("#method-steps", d1);
    var mTablist = $("[data-method-tabs]", d1);
    if (mTablist) mTablist.hidden = false;
    d1.classList.add("method--interactive");

    function methodGo(n) {
      mSteps.forEach(function (s) {
        var on = +s.dataset.step === n;
        s.classList.toggle("is-active", on);
        s.inert = !on;
        if (on) s.removeAttribute("aria-hidden"); else s.setAttribute("aria-hidden", "true");
      });
      mTabs.forEach(function (t) {
        var on = +t.dataset.methodStep === n;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      if (mPanel && mTabs[n - 1]) mPanel.setAttribute("aria-labelledby", mTabs[n - 1].id);
      var key = String(n);
      mLines.forEach(function (el) {
        var parts = (el.dataset.emailSteps || "").split(/\s+/);
        el.classList.toggle("is-email-hl", parts.indexOf(key) !== -1);
      });
    }
    mTabs.forEach(function (t, i) {
      t.addEventListener("click", function () { methodGo(+t.dataset.methodStep); });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        var next = mTabs[(i + k + mTabs.length) % mTabs.length];
        next.focus();
        methodGo(+next.dataset.methodStep);
      });
    });
    methodGo(1);
  }

  /* Demo 2: stage tabs */
  var d2 = $("[data-demo2]");
  if (d2) {
    var tabs = $$("[data-stage]", d2), rows = $$("tbody tr", d2), panel = $("#d2-panel", d2);
    $("[data-tabs]", d2).hidden = false;
    function stage(s) {
      tabs.forEach(function (t) { var on = +t.dataset.stage === s; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; });
      panel.setAttribute("aria-labelledby", "d2-t" + s);
      var active = tabs[s - 1];
      var stepEl = $("[data-d2-step]", d2);
      if (stepEl) stepEl.textContent = "Step " + s + " of " + tabs.length;
      var st = $("[data-d2-status]", d2);
      if (st && active) st.textContent = "Step " + s + " of " + tabs.length + ": " + active.textContent.trim();
      rows.forEach(function (r) {
        var drop = +r.dataset.drop, pass = (r.dataset.pass || "").split("|"), cell = r.querySelector(".st"), html;
        if (drop && drop <= s) {
          r.classList.add("is-dropped");
          html = '<span class="badge badge--drop">SKIPPED · ' + r.dataset.reason + "</span>";
        } else {
          r.classList.remove("is-dropped");
          var label = pass[s - 1] || pass[pass.length - 1];
          html = label === "READY" ? '<span class="badge badge--ok">READY</span>' : '<span class="badge badge--pass">✓ ' + label + "</span>";
        }
        cell.innerHTML = html;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { stage(+t.dataset.stage); });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!k) return; e.preventDefault();
        var n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); stage(+n.dataset.stage);
      });
    });
    stage(5);
  }

  /* spotlight borders (pointer devices only) */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    $$(".bc").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--mx", (e.clientX - r.left) + "px");
        c.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* scroll-spy */
  var links = $$(".nav__links a");
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) { a.removeAttribute("aria-current"); });
          if (map[e.target.id]) map[e.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section").forEach(function (s, i) { if (!s.id) s.id = "sec-" + i; so.observe(s); });
  }
})();
