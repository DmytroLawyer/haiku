/* HAIKU: слайдер, галерея, мови, адреси хайку.
   Дані беруться з js/haiku-data.js, який пише бот «Володар хайку». */
(function () {
  "use strict";

  // найновіше хайку перше
  var works = (window.HAIKU || []).slice().sort(function (a, b) { return b.id.localeCompare(a.id); });

  // На справжньому сайті кожне хайку має адресу виду /012/.
  // У попередньому перегляді (без мітки haiku-paths) адреси виду #haiku-012.
  var PATHS = !!document.querySelector('meta[name="haiku-paths"]') && /^https?:$/.test(location.protocol);
  var ROOT_URL = new URL(".", document.baseURI);   // корінь сайту
  var ROOT = ROOT_URL.pathname;
  var PAGES = { gallery: 1, about: 1, donate: 1 };

  var TEXT = {
    ua: {
      tagline: "поетична галерея", gallery: "Галерея", random: "Випадкове хайку", about: "Про автора",
      aboutHtml: '<p>Я українець, юрист. Люблю технології, фотографію, музику, класичні вірші та хайку...</p><p>Зараз служу у ЗСУ. Мистецтво тут додає мені сил та витримки.</p><p>Ділитися творчістю вирішив тоді, коли зрозумів, що немає ніякого сенсу тримати все в собі.</p><p>Тут мої хайку та їх літературні переклади англійською. Окремі мої тексти також звучать і в піснях. У моєму музичному проєкті Pipewave виходить альбом «Хвиля». Знайти просто: наберіть Pipewave у пошуку Spotify, Apple Music, YouTube Music, Deezer чи будь-якого іншого стрімінгу, яким користуєтесь. Або одразу за посиланнями: <a href="https://open.spotify.com/artist/3G5NlQvoBkcvka12Nkv9hd" target="_blank" rel="noopener">Spotify</a> і <a href="https://www.youtube.com/@Pipewavemusic" target="_blank" rel="noopener">YouTube</a>.</p>',
      donate: "Підтримати", donateTitle: "Підтримати автора",
      donateText: "Якщо ці хайку вам відгукнулись, автора можна підтримати.",
      net: "Мережа", copy: "Копіювати", copied: "Скопійовано", jar: "банка", jarNet: "Карткою будь-якого банку", open: "Відкрити",
      empty: "Тут скоро з’являться хайку.",
      foot: "© 2026 Мандрівник. Усі права збережено.",
      prev: "Попереднє хайку", next: "Наступне хайку", art: "Малюнок до хайку №"
    },
    en: {
      tagline: "poetry gallery", gallery: "Gallery", random: "Random haiku", about: "About",
      aboutHtml: '<p>I’m Ukrainian and a lawyer. I love technology, photography, music, classical poetry and haiku...</p><p>I’m currently serving in the Armed Forces of Ukraine. Art gives me strength and endurance here.</p><p>I decided to share my work when I realised there is no point at all in keeping everything inside.</p><p>Here are my haiku and their literary translations into English. Some of my texts can also be heard in songs. My music project Pipewave is releasing the album “Khvylia” (“Wave”). It’s easy to find: type Pipewave into the search on Spotify, Apple Music, YouTube Music, Deezer or any other streaming service you use. Or go straight to <a href="https://open.spotify.com/artist/3G5NlQvoBkcvka12Nkv9hd" target="_blank" rel="noopener">Spotify</a> and <a href="https://www.youtube.com/@Pipewavemusic" target="_blank" rel="noopener">YouTube</a>.</p>',
      donate: "Donation", donateTitle: "Support the author",
      donateText: "If these haiku spoke to you, you can support the author.",
      net: "Network", copy: "Copy", copied: "Copied", jar: "jar", jarNet: "By card from any bank", open: "Open",
      empty: "Haiku will appear here soon.",
      foot: "© 2026 Mandrivnyk. All rights reserved.",
      prev: "Previous haiku", next: "Next haiku", art: "Drawing for haiku No."
    }
  };

  var $ = function (id) { return document.getElementById(id); };
  var slider = $("slider"), dots = $("dots"), grid = $("grid");
  var prevBtn = $("prev"), nextBtn = $("next"), randomBtn = $("random-btn");
  var views = { home: $("view-home"), gallery: $("view-gallery"), about: $("view-about"), donate: $("view-donate") };

  var lang = "ua";
  try { if (localStorage.getItem("haiku-lang") === "en") lang = "en"; } catch (e) {}
  var view = "home";
  var current = 0;
  // якщо робіт більше, замість крапок показуємо лічильник «3 / 30»; на телефоні місця менше
  var MANY = window.matchMedia && window.matchMedia("(max-width: 860px)").matches ? 7 : 12;

  // Прочитані хайку цього читача. «Випадкове хайку» не повторює роботи,
  // доки лишаються непрочитані. Зберігається в браузері читача.
  var seen = {};
  try {
    (JSON.parse(localStorage.getItem("haiku-seen")) || []).forEach(function (id) { seen[id] = true; });
  } catch (e) {}

  function saveSeen() {
    try { localStorage.setItem("haiku-seen", JSON.stringify(Object.keys(seen))); } catch (e) {}
  }

  function markSeen(id) {
    if (seen[id]) return;
    seen[id] = true;
    saveSeen();
  }

  function pickUnread() {
    var pool = [];
    works.forEach(function (w, i) { if (!seen[w.id] && i !== current) pool.push(i); });
    if (!pool.length) {            // усе прочитано: починаємо нове коло
      seen = {};
      if (works[current]) seen[works[current].id] = true;
      works.forEach(function (w, i) { if (i !== current) pool.push(i); });
      saveSeen();
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function asset(path) { return new URL(path, ROOT_URL).href; }

  function lines(work) { return (work[lang] && work[lang].length ? work[lang] : work.ua) || []; }

  function fillHaiku(p, work) {
    p.textContent = "";
    p.lang = lang === "ua" ? "uk" : "en";
    lines(work).forEach(function (t) { p.appendChild(el("span", "", t)); });
  }

  // ---------- адреси ----------

  function urlFor(v, id) {
    if (PATHS) return ROOT + (v === "home" && id ? id + "/" : "") + (v !== "home" ? "#" + v : "");
    return "#" + (v === "home" ? (id ? "haiku-" + id : "home") : v);
  }

  function parseLocation() {
    var h = location.hash.replace(/^#/, "");
    if (PAGES[h]) return { view: h };
    var m = /^haiku-(\d+)$/.exec(h);
    if (m) return { view: "home", id: m[1] };
    if (PATHS) {
      m = /\/(\d{3,})\/(?:index\.html)?$/.exec(location.pathname);
      if (m) return { view: "home", id: m[1] };
    }
    return { view: "home" };
  }

  function indexOfId(id) {
    for (var i = 0; i < works.length; i++) if (works[i].id === id) return i;
    return 0;
  }

  function show(name) {
    view = name;
    Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
    document.querySelectorAll("[data-go]").forEach(function (a) {
      if (a.dataset.go === name && name !== "home") a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function render(state, fade) {
    show(state.view);
    if (state.view === "home") goTo(state.id ? indexOfId(state.id) : 0, false, fade);
    else views[state.view].scrollTop = 0;
  }

  // перейти на екран і записати це в адресу (кнопка «назад» повертає)
  function navigate(v, id, fade) {
    var url = urlFor(v, id);
    if (PATHS) {
      try { history.pushState(null, "", url); } catch (e) {}
      render({ view: v, id: id }, fade);
    } else if (location.hash === url) {
      render({ view: v, id: id }, fade);
    } else {
      pendingFade = fade;
      location.hash = url;
    }
  }
  var pendingFade = false;

  // ---------- побудова ----------

  function build() {
    if (!works.length) {
      slider.appendChild(el("p", "empty"));
      prevBtn.hidden = true; nextBtn.hidden = true; randomBtn.hidden = true;
      return;
    }

    works.forEach(function (w, i) {
      var slide = el("article", "slide slide--text-" + (w.textSide === "right" ? "right" : "left"));
      slide.style.setProperty("--ar", (w.w / w.h).toFixed(4));
      slide.dataset.id = w.id;

      var art = el("div", "slide__art");
      var img = new Image();
      img.width = w.w; img.height = w.h;
      if (i > 0) { img.loading = "lazy"; img.decoding = "async"; }
      img.src = asset(w.img);
      art.appendChild(img);

      var text = el("div", "slide__text");
      text.appendChild(el("p", "num", "№ " + w.id));
      text.appendChild(el("span", "bar bar--s"));
      text.appendChild(el("p", "haiku"));
      text.appendChild(el("span", "bar bar--l"));

      slide.appendChild(art); slide.appendChild(text);
      slider.appendChild(slide);

      var card = el("a", "card"); card.href = urlFor("home", w.id);
      card.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault(); navigate("home", w.id);
      });
      var ci = el("span", "card__img"); var cimg = new Image();
      cimg.loading = "lazy"; cimg.decoding = "async"; cimg.alt = "";
      cimg.src = asset(w.thumb || w.img);
      cimg.style.objectPosition = w.textSide === "right" ? "15% 50%" : "100% 50%";
      ci.appendChild(cimg);
      card.appendChild(ci);
      card.appendChild(el("span", "card__num", "№ " + w.id));
      card.appendChild(el("span", "card__line"));
      grid.appendChild(card);
    });

    if (works.length > 1 && works.length <= MANY) {
      works.forEach(function (w, i) {
        var b = el("button"); b.type = "button"; b.setAttribute("aria-label", "№ " + w.id);
        b.addEventListener("click", function () { goTo(i, true); });
        dots.appendChild(b);
      });
    }
    if (works.length < 2) { prevBtn.hidden = true; nextBtn.hidden = true; randomBtn.hidden = true; }
  }

  // ---------- копіювання адреси гаманця ----------

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? ok() : fail(); } catch (e) { fail(e); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-copy]");
    if (!b) return;
    var done = function () {
      b.textContent = TEXT[lang].copied; b.classList.add("is-done");
      setTimeout(function () { b.textContent = TEXT[lang].copy; b.classList.remove("is-done"); }, 1600);
    };
    var select = function () {            // якщо браузер не дав скопіювати, виділяємо адресу, щоб скопіювати вручну
      var code = b.parentNode.querySelector(".wallet__addr"), r = document.createRange();
      r.selectNodeContents(code); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    };
    copyText(b.dataset.copy).then(done, select);
  });

  // ---------- мова ----------

  function applyLang() {
    var t = TEXT[lang];
    document.documentElement.lang = lang === "ua" ? "uk" : "en";
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t[n.dataset.i18n]; });
    document.querySelectorAll("[data-i18n-html]").forEach(function (n) { n.innerHTML = t[n.dataset.i18nHtml]; });
    document.querySelectorAll("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); });
    prevBtn.setAttribute("aria-label", t.prev); nextBtn.setAttribute("aria-label", t.next);
    var empty = slider.querySelector(".empty"); if (empty) empty.textContent = t.empty;
    var slides = slider.querySelectorAll(".slide"), cards = grid.children;
    works.forEach(function (w, i) {
      fillHaiku(slides[i].querySelector(".haiku"), w);
      slides[i].querySelector("img").alt = t.art + " " + w.id;
      cards[i].querySelector(".card__line").textContent = lines(w)[0] || "";
    });
  }

  // ---------- слайдер ----------

  // fade = перейти одразу, з м'якою появою (для «Випадкового хайку» й далеких стрибків)
  function goTo(i, smooth, fade) {
    if (!works.length) return;
    i = Math.max(0, Math.min(works.length - 1, i));
    var jump = fade || (smooth && Math.abs(i - current) > 1);
    if (jump) {
      slider.classList.remove("is-jump"); void slider.offsetWidth; slider.classList.add("is-jump");
    }
    var instant = jump || !smooth;
    slider.scrollTo({ left: i * slider.clientWidth, behavior: instant ? "instant" : "smooth" });
    if (instant) setCurrent(i, smooth);
  }

  function setCurrent(i, touchAddress) {
    current = i;
    if (view === "home" && works[i]) markSeen(works[i].id);
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === works.length - 1;
    if (works.length > MANY) {
      // лічильник на власній підкладці, щоб читався і поверх темного малюнка
      var c = dots.firstChild || dots.appendChild(el("span", "counter"));
      c.textContent = (i + 1) + " / " + works.length;
    }
    else Array.prototype.forEach.call(dots.children, function (b, k) { b.setAttribute("aria-current", String(k === i)); });
    if (touchAddress && view === "home" && works[i]) {
      try { history.replaceState(null, "", urlFor("home", works[i].id)); } catch (e) {}
    }
  }

  // де слайдер стоїть насправді
  function syncCurrent() {
    if (view !== "home" || !slider.clientWidth || !works.length) return;
    var i = Math.round(slider.scrollLeft / slider.clientWidth);
    if (i !== current) setCurrent(i, true);
  }
  slider.addEventListener("scroll", syncCurrent, { passive: true });

  prevBtn.addEventListener("click", function () { goTo(current - 1, true); });
  nextBtn.addEventListener("click", function () { goTo(current + 1, true); });
  document.addEventListener("keydown", function (e) {
    if (view !== "home" || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1, true); }
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1, true); }
  });
  window.addEventListener("resize", function () { if (view === "home") goTo(current, false); });

  randomBtn.addEventListener("click", function () {
    if (works.length < 2) return;
    var onHome = view === "home";
    syncCurrent();
    if (!onHome) current = -1;      // з іншої сторінки підходить будь-яке непрочитане
    var i = pickUnread();
    if (onHome) goTo(i, true, true);
    else navigate("home", works[i].id, true);
  });

  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () {
      lang = b.dataset.lang;
      try { localStorage.setItem("haiku-lang", lang); } catch (e) {}
      applyLang();
    });
  });

  // меню й логотип: перемикаємо екран без перезавантаження сторінки
  document.querySelectorAll("a[data-go]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      navigate(a.dataset.go);
    });
  });

  function onLocationChange() { var f = pendingFade; pendingFade = false; render(parseLocation(), f); }
  window.addEventListener("hashchange", onLocationChange);
  window.addEventListener("popstate", onLocationChange);

  build();
  applyLang();
  render(parseLocation());
})();
