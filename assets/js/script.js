(function () {
  const ga = (name, params) => { if (typeof gtag === "function") gtag("event", name, params); };
  let live = null; // the band's song, while the video plays

  // Press that just came out wears a small "New" until its date passes
  document.querySelectorAll(".fresh[data-until]").forEach((li) => {
    if (Date.now() > Date.parse(li.dataset.until)) li.classList.remove("fresh");
  });

  // Each part rises a little as it comes into view (without the script, everything simply shows)
  const rise = document.querySelectorAll(".rise");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rise.forEach((el) => io.observe(el));
  } else rise.forEach((el) => el.classList.add("in"));

  // The bar: the part you're in gets its colour under its name
  const links = {};
  document.querySelectorAll(".bar nav a").forEach((a) => { links[a.getAttribute("href").slice(1)] = a; });
  const spy = () => {
    let cur = null;
    Object.keys(links).forEach((id) => {
      const s = document.getElementById(id);
      if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = id;
    });
    Object.keys(links).forEach((id) => {
      links[id].classList.toggle("on", id === cur);
      if (id === cur) links[id].setAttribute("aria-current", "true"); else links[id].removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", spy, { passive: true });
  spy();

  // Papers: the chips narrow the list to one thread
  const chips = document.querySelectorAll(".filter button");
  chips.forEach((b) => b.addEventListener("click", () => {
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
    document.querySelectorAll("#papers-list li").forEach((li) => {
      li.classList.toggle("out", b.dataset.cat !== "all" && li.dataset.cat !== b.dataset.cat);
    });
    ga("filter_papers", { thread: b.dataset.cat });
  }));

  // "Show all": reveal the rest of a list, and fold it back
  document.querySelectorAll("button.more").forEach((btn) => {
    const list = document.getElementById(btn.getAttribute("aria-controls"));
    if (!list) return;
    const label = btn.textContent;
    btn.addEventListener("click", () => {
      const open = list.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show fewer" : label;
      if (!open) list.closest("section").scrollIntoView({ block: "start" });
    });
  });

  // The setlist beside the video: the main song, or the +1
  const player = document.querySelector(".player");
  const video = player && player.querySelector("video");
  if (player && video) {
    const tracks = player.querySelectorAll(".tracks button");
    tracks.forEach((b) => b.addEventListener("click", () => {
      tracks.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      video.pause();
      video.poster = b.dataset.poster;
      video.src = b.dataset.src;
      player.classList.toggle("wide", b.dataset.shape === "wide");
    }));
    // while the band plays, the tab says what's on
    const song = () => (player.querySelector('.tracks [aria-pressed="true"]') || {}).dataset?.title || "Project42";
    video.addEventListener("play", () => { live = song(); retitle(); });
    ["pause", "ended", "emptied"].forEach((t) => video.addEventListener(t, () => { live = null; retitle(); }));
  }

  // The tab: leave it and it misses you, come back and it's coming back to life for a moment
  const title = document.title;
  function retitle() { document.title = live ? "▶︎ " + live + " · Project42" : document.hidden ? "Wish you were here" : title; }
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

  // The photos are just photos: no "Save image" menu and no dragging them out of the page
  document.querySelectorAll(".hero-photo img, .bar .name img").forEach((img) =>
    ["contextmenu", "dragstart"].forEach((t) => img.addEventListener(t, (e) => e.preventDefault())));

  // For whoever opens the console
  console.log("%cHey you.%c\nNo framework, no build step, and no GPUs were harmed in serving this page.\nSay hi: ggianluca@hsph.harvard.edu", "font-weight:600", "");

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
