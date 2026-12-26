(function () {
  const root = document.documentElement;
  const ga = (name, params) => { if (typeof gtag === "function") gtag("event", name, params); };
  let live = null; // the band's song, while the video plays

  // Light / dark: every visit starts on the light side. This flips it for the rest of the visit (nothing is saved),
  // and keeps the browser's own bar (theme-color) in step
  const mode = document.querySelector(".mode");
  const tint = document.querySelector('meta[name="theme-color"]');
  const isDark = () => root.getAttribute("data-theme") === "dark";
  const label = () => {
    if (mode) mode.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
    if (tint) tint.setAttribute("content", isDark() ? "#0f0f0f" : "#fbfbfa");
  };
  label();

  // The record: it just keeps turning, and a click gives it a spin. (It used to switch to the 2026 remaster, which
  // is shelved for now; its styles still sit under data-style="remaster", and nothing here sets that)
  const mix = document.querySelector(".mix");
  const isRemaster = () => root.getAttribute("data-style") === "remaster";
  const mixLabel = () => mix && mix.setAttribute("aria-label", "Give the record a spin");
  mixLabel();

  // Under the switches, always: which pressing and which side is on. Flip one and its half lights up for a moment;
  // anything else the page has to say fades in over both
  const note = document.querySelector(".note");
  const part = (c) => note && note.querySelector(c);
  const press = part(".press"), side = part(".side"), aside = part(".say");
  const song = () => isDark() ? "The dark side of the moon" : "Here comes the sun";
  const pressing = () => isRemaster() ? "The 2026 remaster" : "The original mono";
  const show = () => {
    if (press) press.textContent = pressing();
    if (side) side.textContent = song();
  };
  show();
  let glow, hide;
  const light = (which) => {
    if (!note) return;
    note.classList.remove("lit-press", "lit-side");
    note.classList.add("lit-" + which);
    clearTimeout(glow);
    glow = setTimeout(() => note.classList.remove("lit-" + which), 1400);
  };
  const hush = () => { clearTimeout(hide); if (note) note.classList.remove("saying"); };
  const say = (text, ms) => {
    if (!aside) return;
    aside.textContent = text;
    note.classList.add("saying");
    clearTimeout(hide);
    if (ms) hide = setTimeout(hush, ms);
  };
  // Anything else the page has to say: the photo says it if it's on screen, otherwise the line under the switches.
  // (the photo used to do the talking; now the line under the switches always does)
  let speak = null, shush = () => {}, inView = () => false;
  const tell = (text, ms = 2400) => { if (speak && inView()) speak(text, "en", ms); else say(text, ms); };
  const egg = (name) => ga("easter_egg", { egg: name });

  let flips = 0, last = 0;
  if (mode) mode.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    mode.classList.toggle("spin");
    label();
    show();
    light("side");

    // Flick it fast enough and it starts keeping count
    const now = Date.now();
    flips = now - last < 1500 ? flips + 1 : 1;
    last = now;
    if (flips >= 14) say(flips + " flips. Comfortably numb yet?", 2600);
    else if (flips >= 8) say(flips + " flips. Hello, goodbye, hello, goodbye.", 2600);
    else if (flips >= 4) say(flips + " flips. Still less energy than one AI prompt.", 2600);
    else hush();
    if (flips === 4) ga("easter_egg", { egg: "flips" });
  });

  // Give the record a spin: a turn one way, then back the other, like a scratch. Spin it nine times fast and it
  // knows which track that is
  let spins = 0, lastSpin = 0;
  if (mix) mix.addEventListener("click", () => {
    const now = Date.now();
    spins = now - lastSpin < 1500 ? spins + 1 : 1;
    lastSpin = now;
    mix.classList.toggle("push");
    light("press");
    if (spins === 9) { say("Revolution 9.", 2600); egg("revolution_9"); }
  });

  // The menu. The header is sticky but pulled up by exactly the menu's offset, so as you scroll the photo and
  // name slide away and only the menu stays on top; the section you're in gets aria-current and its colour
  const header = document.querySelector(".intro");
  const menu = document.querySelector(".menu");
  const items = menu ? [...menu.querySelectorAll('a[href^="#"]')]
    .map((a) => [a, document.getElementById(a.hash.slice(1))]).filter((p) => p[1]) : [];
  // Once it's stuck, the name and a small photo ride in the bar: beside the menu, whose links step over to the right
  // end, or on phones in a row of their own just above it (--brand-row, from the stylesheet, keeps that row in view)
  const brand = document.querySelector(".brand");
  const row = () => (header ? parseFloat(getComputedStyle(header).getPropertyValue("--brand-row")) || 0 : 0);
  const tuck = () => {
    if (!header || !menu) return;
    header.style.setProperty("--tuck", row() - menu.offsetTop + "px");
    header.style.setProperty("--menu-h", menu.offsetHeight + "px");
    const a = menu.firstElementChild, z = menu.lastElementChild;
    if (a && z) header.style.setProperty("--links", z.offsetLeft + z.offsetWidth - a.offsetLeft + "px");
    if (brand) header.style.setProperty("--brand-w", brand.offsetWidth + "px");
  };
  let lit = null;
  let ended = false, steered = 0; // steered: when the page last scrolled itself (a typed title)
  const spy = () => {
    if (!menu) return;
    const edge = menu.getBoundingClientRect();
    root.classList.toggle("stuck", edge.top <= row() + 0.5);
    const line = edge.bottom + window.innerHeight * 0.2;
    let on = null;
    items.forEach(([a, s]) => {
      const r = s.getBoundingClientRect();
      if (r.top <= line && (!a.hasAttribute("data-inner") || r.bottom > line)) on = a;
    });
    // at the very bottom the last one wins, even if it's too short to reach the line
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (items.length && bottom) on = items[items.length - 1][0];
    items.forEach(([a]) => (a === on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    // on a phone the menu is wider than the screen: it slides along so the section you're in stays in view
    if (on && on !== lit) {
      lit = on;
      if (menu.scrollWidth > menu.clientWidth + 1) {
        const x = on.offsetLeft - menu.offsetLeft, w = on.offsetWidth;
        if (x < menu.scrollLeft || x + w > menu.scrollLeft + menu.clientWidth - 40) menu.scrollTo({ left: Math.max(0, x - 24), behavior: "smooth" });
      }
    }
    // and the first time you get all the way down, the record's over
    if (bottom && !ended && window.scrollY > 200 && Date.now() - steered > 2500) { ended = true; tell("The End.", 2600); egg("the_end"); }
  };
  if (menu) menu.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a) ga("menu_click", { section: a.hash.slice(1) });
  });
  tuck();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tuck);

  // Once the page moves, the note under the bar steps aside (only styled in the remaster, on phones)
  let ticking = false;
  const scrolled = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { root.classList.toggle("scrolled", window.scrollY > 24); spy(); ticking = false; });
  };
  window.addEventListener("scroll", scrolled, { passive: true });
  window.addEventListener("resize", () => { tuck(); scrolled(); });
  scrolled();

  // Press that just came out wears a small "New" until its date passes
  document.querySelectorAll(".fresh[data-until]").forEach((li) => {
    if (Date.now() > Date.parse(li.dataset.until)) li.classList.remove("fresh");
  });

  // Leave it alone for a minute and it wonders where everybody went. If the photo is on screen it asks, and looks
  // around while it waits; otherwise the line under the switches does. Come back and the photo is glad to see you
  let idle, away = false, asked = false, aloud = false;
  const wake = () => {
    if (away) {
      away = false;
      hush();
      if (aloud && speak) speak("Oh, there you are.", "en", 1800);
      aloud = false;
    }
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (live) return;
      away = true;
      aloud = !!speak && inView();
      if (aloud) speak("Is there anybody out there?", "en", 0, true);
      else say("Is there anybody out there?");
      if (!asked) { asked = true; ga("easter_egg", { egg: "idle" }); }
    }, 60000);
  };
  ["pointermove", "pointerdown", "keydown", "scroll"].forEach((e) => window.addEventListener(e, wake, { passive: true }));
  wake();

  // Type a song title anywhere on the page (not in a text box) and the page plays along
  const go = (id, text) => {
    const el = document.getElementById(id);
    let done = false;
    const sayIt = () => { if (!done) { done = true; tell(text); } }; // once it's there, the line under the menu says it
    steered = Date.now();
    if ("onscrollend" in window) window.addEventListener("scrollend", sayIt, { once: true });
    setTimeout(sayIt, 1000);
    if (el) el.scrollIntoView();
  };
  const flipTo = (dark) => { if (mode && isDark() !== dark) mode.click(); };
  const typed = {
    help: () => go("contact", "Help!"),
    money: () => go("papers", "Money. Or: who pays for AI?"),
    breathe: () => go("work", "Breathe."),
    time: () => tell("Time: " + new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(new Date()).toLowerCase() + " in Cambridge."),
    sun: () => { flipTo(false); tell("Here comes the sun."); },
    moon: () => { flipTo(true); tell("The dark side of the moon."); },
    revolution: () => { if (mix) mix.click(); setTimeout(() => tell("Revolution."), 450); },
    shine: () => tell("Shine on you crazy diamond."),
    // back to how everyone first sees it: the original mono, on the light side
    letitbe: () => {
      try { localStorage.removeItem("theme"); localStorage.removeItem("style"); } catch (e) {}
      root.removeAttribute("data-theme");
      root.removeAttribute("data-style");
      label(); mixLabel(); show(); tuck(); scrolled();
      setTimeout(() => tell("Let it be."), 50);
    },
  };
  let keys = "";
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
    if (e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    keys = (keys + e.key.toLowerCase()).slice(-12);
    for (const w in typed) if (keys.endsWith(w)) { keys = ""; typed[w](); egg("typed_" + w); break; }
  });

  // Copy the email address and the page says keep talking
  document.addEventListener("copy", () => {
    if (String(window.getSelection && window.getSelection()).includes("ggianluca@")) { tell("Keep talking."); egg("keep_talking"); }
  });

  // Sections rise in as they scroll into view. "reveal" tells the stylesheet someone is watching, so a page whose
  // script never ran still shows every section
  const sections = document.querySelectorAll("section:not(.about)");
  if ("IntersectionObserver" in window) {
    root.classList.add("reveal");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    sections.forEach((s) => io.observe(s));
  } else sections.forEach((s) => s.classList.add("in"));

  // Footer: Cambridge time, and what is probably playing at that hour
  const clock = document.querySelector(".clock");
  const np = document.querySelector(".np");
  const play = ([title, artist]) => {
    np.querySelector(".song").textContent = title;
    np.querySelector(".by").textContent = artist;
    np.hidden = false;
  };
  // Click for the next track: the research, as a playlist
  const playlist = [
    ["Welcome to the Machine", "Pink Floyd"],
    ["Here Comes the Sun", "The Beatles"],
    ["Money", "Pink Floyd"],
    ["Taxman", "The Beatles"],
    ["Breathe", "Pink Floyd"],
    ["Paperback Writer", "The Beatles"],
    ["Us and Them", "Pink Floyd"],
    ["Revolution", "The Beatles"],
    ["The Great Gig in the Sky", "Pink Floyd"],
    ["Come Together", "The Beatles"],
    ["Time", "Pink Floyd"],
    ["Eight Days a Week", "The Beatles"],
    ["Learning to Fly", "Pink Floyd"],
    ["Across the Universe", "The Beatles"],
    ["Comfortably Numb", "Pink Floyd"],
    ["Help!", "The Beatles"],
    ["Shine On You Crazy Diamond", "Pink Floyd"],
    ["Let It Be", "The Beatles"],
  ];
  let skipped = false, next = -1, tick = () => {};
  if (clock && window.Intl) {
    const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
    const parts = new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", hourCycle: "h23", timeZone: "America/New_York" });
    const pick = (h, weekend) =>
      h >= 22 || h < 1 ? ["Is There Anybody Out There?", "Pink Floyd"] :
      h < 6 ? ["I’m Only Sleeping", "The Beatles"] :
      h < 9 ? ["Good Morning Good Morning", "The Beatles"] :
      weekend && h < 19 ? ["Eight Days a Week", "The Beatles"] :
      h < 13 ? ["Welcome to the Machine", "Pink Floyd"] :
      h < 19 ? ["Paperback Writer", "The Beatles"] :
      ["Breathe", "Pink Floyd"];
    tick = () => {
      const now = new Date();
      clock.textContent = fmt.format(now).toLowerCase();
      if (!np || skipped || live) return;
      const p = Object.fromEntries(parts.formatToParts(now).map((x) => [x.type, x.value]));
      play(pick(parseInt(p.hour, 10), p.weekday === "Sat" || p.weekday === "Sun"));
    };
    tick();
    setInterval(tick, 30000);

    if (np) np.addEventListener("click", () => {
      if (live) return;
      if (!skipped) {
        skipped = true;
        const now = np.querySelector(".song").textContent;
        next = playlist.findIndex((s) => s[0] === now);
        ga("easter_egg", { egg: "next_track" });
      }
      next = (next + 1) % playlist.length;
      play(playlist[next]);
    });
  }
  // What's on right now: the band if the video is playing, else the track picked, else the hour's
  const onAir = () => {
    if (!np || np.hidden) return;
    if (live) play([live, "Project42, live"]);
    else if (skipped) play(playlist[next]);
    else tick();
  };

  // The tab: leave it and it misses you, come back and it's coming back to life for a moment; while the band plays
  // it says what's on
  const title = document.title;
  const retitle = () => { document.title = live ? "▶︎ " + live + " · Project42" : document.hidden ? "Wish you were here" : title; };
  let gone = false, revive;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(revive);
    if (document.hidden) gone = true;
    else if (gone && !live) {
      gone = false;
      document.title = "Coming back to life";
      revive = setTimeout(retitle, 2500);
      return;
    }
    retitle();
  });

  // For whoever opens the console
  console.log("%cHey you.%c\nNo framework, no build step, and no GPUs were harmed in serving this page.\nPsst: type a song title anywhere on the page.\nSay hi: ggianluca@hsph.harvard.edu", "font-weight:600", "");

  // The photo is just a photo: no "Save image" menu and no dragging it out of the page
  const avatar = document.querySelector(".avatar");
  if (avatar) ["contextmenu", "dragstart"].forEach((t) => avatar.addEventListener(t, (e) => e.preventDefault()));
  if (brand) brand.addEventListener("dragstart", (e) => e.preventDefault());

  // "Show all": reveal the rest of a list, and fold it back
  document.querySelectorAll("button.more").forEach((btn) => {
    const list = document.getElementById(btn.getAttribute("aria-controls"));
    if (!list) return;
    const label = btn.textContent;
    btn.addEventListener("click", () => {
      const open = list.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show fewer" : label;
    });
  });

  // Papers by topic. A topic shows every paper under it (the hidden ones too) and puts Show all away; All brings
  // the list back as it was. The topic words under the opening line pick one and go down to the papers
  const plist = document.getElementById("papers-list");
  const chips = [...document.querySelectorAll(".filter button[data-topic]")];
  const papers = plist ? [...plist.children] : [];
  const pick = (topic, from) => {
    if (!plist) return;
    const all = topic === "all";
    plist.classList.toggle("filtered", !all);
    papers.forEach((li) => li.classList.toggle("hit", !all && (li.dataset.topics || "").split(" ").includes(topic)));
    chips.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topic === topic)));
    if (from) ga("filter_papers", { topic, from });
  };
  // each button's count, from the papers themselves
  chips.forEach((b) => {
    const n = b.querySelector("span");
    if (n && b.dataset.topic !== "all") n.textContent = papers.filter((li) => (li.dataset.topics || "").split(" ").includes(b.dataset.topic)).length;
    b.addEventListener("click", () => pick(b.dataset.topic, "papers"));
  });
  document.querySelectorAll(".topics a[data-topic]").forEach((a) => a.addEventListener("click", () => pick(a.dataset.topic, "topics")));

  // "Watch us": the poster is already on the page, so this just starts the song
  const watch = document.querySelector('button.inline[aria-controls="video"]');
  const video = document.getElementById("video");
  if (watch && video) watch.addEventListener("click", () => {
    const v = video.querySelector("video");
    if (!v) return;
    v.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    v.play().catch(() => {});
  });

  // The setlist under the video: the main song, or the +1
  if (video) video.querySelectorAll(".track").forEach((t) => t.addEventListener("click", () => {
    const v = video.querySelector("video");
    if (!v || t.getAttribute("aria-pressed") === "true") return;
    video.querySelectorAll(".track").forEach((x) => x.setAttribute("aria-pressed", String(x === t)));
    video.classList.toggle("tall", t.dataset.shape === "tall");
    v.poster = t.dataset.poster;
    v.src = t.dataset.src;
    v.play().catch(() => {});
  }));

  // While the band plays, the tab and the footer say what's on
  const stage = video && video.querySelector("video");
  if (stage) {
    const onStage = () => {
      const t = video.querySelector('.track[aria-pressed="true"]');
      return t ? t.dataset.title : "";
    };
    stage.addEventListener("playing", () => { live = onStage() || null; retitle(); onAir(); });
    ["pause", "ended", "emptied"].forEach((e) => stage.addEventListener(e, () => {
      if (!live) return;
      live = null;
      retitle();
      onAir();
    }));
  }

  // On air: the screen shows a still until someone presses play, then YouTube in its privacy-enhanced mode (nothing
  // from YouTube but the still until then). The cards switch the channel and roll it; without this script, both
  // simply open YouTube
  const onair = document.querySelector(".onair");
  if (onair) {
    const screen = onair.querySelector(".screen"), tv = onair.querySelector(".tv");
    const cues = [...onair.querySelectorAll(".cue")];
    const roll = (cue) => {
      cues.forEach((c) => c === cue ? c.parentElement.setAttribute("aria-current", "true") : c.parentElement.removeAttribute("aria-current"));
      const f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + cue.dataset.yt + "?autoplay=1&rel=0&playsinline=1";
      f.title = cue.dataset.name + " interview";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      screen.replaceChildren(f);
      if (stage && !stage.paused) stage.pause();
      if (screen.getBoundingClientRect().top < 0) screen.scrollIntoView({ block: "start" });
      ga("interview_play", { outlet: cue.dataset.name });
    };
    if (tv) tv.addEventListener("click", (e) => {
      e.preventDefault();
      roll(cues.find((c) => c.parentElement.getAttribute("aria-current") === "true") || cues[0]);
    });
    cues.forEach((c) => c.addEventListener("click", (e) => { e.preventDefault(); roll(c); }));
  }

  // Next on the setlist: a song for the band to cover. It goes to Analytics as typed, minus anything that looks like
  // an email address, a link or a phone number, and at most five a visit
  const sug = document.querySelector(".suggest");
  if (sug) {
    const box = sug.querySelector("input"), thanks = sug.querySelector(".thanks");
    let sent = 0;
    sug.addEventListener("submit", (e) => {
      e.preventDefault();
      const t = box.value.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+|\+?\d[\d\s().-]{6,}\d/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
      if (t.length < 2) { thanks.textContent = "A song, and who it’s by."; return; }
      if (sent >= 5) { thanks.textContent = "That’s a full setlist already. Thank you!"; return; }
      sent++;
      ga("cover_suggestion", { suggestion: t });
      thanks.textContent = "♪ " + t + ": on the list for the band. Thank you!";
      box.value = "";
    });
  }
})();
