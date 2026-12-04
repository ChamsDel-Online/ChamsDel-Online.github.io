/* Shared helpers for chamsdel.online free tools: copy results, share link, print, next steps.
   Each tool page sets window.TOOLKIT = { name, root, result, form, run, next, share, state } before this loads. */
(function () {
  var C = window.TOOLKIT || {};
  var roots = Array.prototype.slice.call(document.querySelectorAll(C.root || ".tool-card"));
  if (!roots.length) return;
  var root = roots[roots.length - 1];
  roots.forEach(function (r) { r.classList.add("tk-print-root"); });

  function $all(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function track(name) { try { if (window.gtag) window.gtag("event", name, { tool_name: C.name || document.title }); } catch (e) {} }

  function controls() {
    var scope = C.form ? $all(C.form) : roots;
    var list = [];
    scope.forEach(function (s) { $all("input[name], select[name], textarea[name]", s).forEach(function (el) { if (el.type !== "file" && list.indexOf(el) < 0) list.push(el); }); });
    return list;
  }

  function getState() {
    if (C.state && C.state.get) return C.state.get();
    var out = {}, boxes = {};
    controls().forEach(function (el) {
      if (el.type === "checkbox") {
        var all = $all('input[type="checkbox"][name="' + el.name + '"]', el.form || root);
        if (all.length > 1 && all.every(function (b) { return b.value && b.value !== "on"; })) {
          boxes[el.name] = boxes[el.name] || [];
          if (el.checked) boxes[el.name].push(el.value);
        } else {
          var idx = all.indexOf(el);
          out[el.name + (all.length > 1 ? "_" + idx : "")] = el.checked ? "1" : "0";
        }
      } else if (el.type === "radio") {
        if (el.checked) out[el.name] = el.value;
      } else {
        out[el.name] = el.value;
      }
    });
    Object.keys(boxes).forEach(function (k) { out[k] = boxes[k].join("|"); });
    return out;
  }

  function setState(obj) {
    if (C.state && C.state.set) { C.state.set(obj); return; }
    controls().forEach(function (el) {
      if (el.type === "checkbox") {
        var all = $all('input[type="checkbox"][name="' + el.name + '"]', el.form || root);
        if (all.length > 1 && all.every(function (b) { return b.value && b.value !== "on"; })) {
          if (Object.prototype.hasOwnProperty.call(obj, el.name)) el.checked = obj[el.name].split("|").indexOf(el.value) >= 0;
        } else {
          var key = el.name + (all.length > 1 ? "_" + all.indexOf(el) : "");
          if (Object.prototype.hasOwnProperty.call(obj, key)) el.checked = obj[key] === "1";
        }
      } else if (el.type === "radio") {
        if (Object.prototype.hasOwnProperty.call(obj, el.name)) el.checked = el.value === obj[el.name];
      } else if (Object.prototype.hasOwnProperty.call(obj, el.name)) {
        el.value = obj[el.name];
      }
    });
    controls().forEach(function (el) {
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  function shareUrl() {
    var u = new URL(location.href.split("#")[0]);
    u.search = "";
    var s = getState();
    Object.keys(s).forEach(function (k) { if (s[k] !== "" && s[k] != null) u.searchParams.set(k, s[k]); });
    u.searchParams.set("r", "1");
    return u.toString();
  }

  /* DOM to plain markdown-ish text */
  function toText(node) {
    var out = "";
    function walk(n, listDepth) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/\s+/g, " "); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (tag === "button" || tag === "script" || tag === "style" || tag === "svg" || n.hasAttribute("data-tk-skip")) return;
      if (n.hidden || (n.offsetParent === null && tag !== "body" && getComputedStyle(n).position !== "fixed" && !n.closest("details"))) return;
      if (tag === "textarea") { out += "\n" + n.value + "\n"; return; }
      if (tag === "br") { out += "\n"; return; }
      var block = /^(p|div|section|article|ul|ol|table|tr|h1|h2|h3|h4|h5|blockquote|details|summary)$/.test(tag);
      if (/^h[1-5]$/.test(tag)) out += "\n\n" + "###".slice(0, Math.min(3, Number(tag[1]))) + " ";
      else if (tag === "li") out += "\n" + "  ".repeat(Math.max(0, listDepth - 1)) + "- ";
      else if (tag === "tr") out += "\n";
      else if (block) out += "\n";
      var depth = (tag === "ul" || tag === "ol") ? listDepth + 1 : listDepth;
      for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i], depth);
      if (tag === "td" || tag === "th") out += " | ";
      if (tag === "a" && n.getAttribute("href") && !/^#/.test(n.getAttribute("href"))) out += " (" + n.href + ")";
      if (block) out += "\n";
    }
    walk(node, 0);
    return out.replace(/[ \t]+\n/g, "\n").replace(/\n[ \t]+(?!-)/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function resultText() {
    if (C.text) return C.text();
    var els = [];
    roots.forEach(function (r) { els = els.concat($all(C.result || ".tool-result", r)); });
    return els.map(toText).filter(Boolean).join("\n\n");
  }

  function copy(text, btn, label) {
    function done(ok) {
      btn.textContent = ok ? "Copied" : "Press Ctrl+C to copy";
      setTimeout(function () { btn.textContent = label; }, 1800);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); done(ok);
    }
  }

  /* Action bar */
  var bar = document.createElement("div");
  bar.className = "tk-actions";
  bar.setAttribute("data-tk-skip", "");
  bar.setAttribute("aria-label", "Save or share this result");
  function addBtn(label, fn) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "tk-btn"; b.textContent = label;
    b.addEventListener("click", function () { fn(b, label); });
    bar.appendChild(b); return b;
  }
  if (C.copy !== false) addBtn("Copy results", function (b, l) {
    var header = "# " + (C.name || document.title) + "\n" + (C.share === false ? location.href.split("?")[0] : shareUrl()) + "\n\n";
    copy(header + resultText() + "\n\nMade with " + (C.name || "a free tool") + " at chamsdel.online", b, l);
    track("tool_copy_results");
  });
  if (C.share !== false) {
    addBtn("Copy share link", function (b, l) {
      var url = shareUrl();
      try { history.replaceState(null, "", url); } catch (e) {}
      copy(url, b, l); track("tool_share_link");
    });
  }
  addBtn("Print or save PDF", function () { track("tool_print"); window.print(); });
  var note = document.createElement("p");
  note.className = "tk-note";
  note.textContent = C.share === false
    ? "Copy keeps a text version of your result. Nothing you enter leaves your browser."
    : "The share link stores your answers in the URL, so anyone with the link sees the same result. Nothing is saved on a server.";
  var anchor = C.barAfter ? document.querySelector(C.barAfter) : null;
  var results = $all(C.result || ".tool-result", root);
  var last = anchor || results[results.length - 1];
  if (last && last.parentNode) last.parentNode.insertBefore(bar, last.nextSibling); else root.appendChild(bar);
  bar.parentNode.insertBefore(note, bar.nextSibling);

  /* Print: show full textarea contents */
  window.addEventListener("beforeprint", function () {
    roots.forEach(function (r) {
      $all("textarea", r).forEach(function (ta) {
        var d = ta.nextElementSibling && ta.nextElementSibling.classList.contains("tk-print-text") ? ta.nextElementSibling : null;
        if (!d) { d = document.createElement("div"); d.className = "tk-print-text"; ta.parentNode.insertBefore(d, ta.nextSibling); }
        d.textContent = ta.value;
      });
    });
  });

  /* Next steps */
  if (C.next && C.next.length) {
    var sec = document.createElement("section");
    sec.className = "panel tk-next";
    sec.id = "next-steps";
    var h = "<h2 class=\"card-title\">What to do with your result</h2><div class=\"tk-next-grid\">";
    C.next.forEach(function (n) {
      h += "<a class=\"tk-next-card\" href=\"" + n.href + "\"><span class=\"tk-next-kind\">" + n.kind + "</span><span class=\"tk-next-title\">" + n.title + "</span><span class=\"tk-next-desc\">" + n.desc + "</span></a>";
    });
    sec.innerHTML = h + "</div>";
    root.parentNode.insertBefore(sec, root.nextSibling);
  }

  /* Restore from URL */
  var params = new URLSearchParams(location.search);
  if (params.get("r") === "1" && C.share !== false) {
    var obj = {};
    params.forEach(function (v, k) { if (k !== "r") obj[k] = v; });
    setState(obj);
    if (C.run) { var btn = root.querySelector(C.run); if (btn) btn.click(); }
  }
  window.TOOLKIT.getState = getState;
  window.TOOLKIT.shareUrl = shareUrl;
  window.TOOLKIT.toText = toText;
}());
