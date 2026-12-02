/* Mobile nav toggle. Desktop layout is unchanged.
   Safe if the button is already in the HTML. */
(function () {
  var header = document.querySelector(".topbar");
  if (!header) return;
  var nav = header.querySelector("nav.nav");
  if (!nav) return;

  var btn = header.querySelector(".nav-toggle");
  if (!btn) {
    btn = document.createElement("button");
    btn.className = "nav-toggle";
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Open menu");
    btn.textContent = "Menu";
    nav.parentNode.insertBefore(btn, nav);
  }

  if (!nav.id) nav.id = "site-nav";
  btn.setAttribute("aria-controls", nav.id);

  function isOpen() {
    return btn.getAttribute("aria-expanded") === "true";
  }

  function setOpen(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    btn.textContent = open ? "Close" : "Menu";
    header.classList.toggle("nav-open", open);
  }

  setOpen(false);

  btn.addEventListener("click", function () {
    setOpen(!isOpen());
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) {
      setOpen(false);
      btn.focus();
    }
  });

  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("click", function (e) {
    if (isOpen() && !header.contains(e.target)) setOpen(false);
  });

  if (window.matchMedia) {
    var mq = window.matchMedia("(min-width: 1101px)");
    var onChange = function (ev) {
      if (ev.matches) setOpen(false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
})();
