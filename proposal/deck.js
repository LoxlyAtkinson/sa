(() => {
  const steps = Array.from(document.querySelectorAll(".step"));
  const total = steps.length;
  const prev = document.getElementById("prev");
  const next = document.getElementById("next");
  const count = document.getElementById("count");
  const bar = document.getElementById("progress");
  const name = document.getElementById("stepName");
  const dots = document.getElementById("dots");
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbCap = document.getElementById("lbCap");
  const lbClose = document.getElementById("lbClose");
  const lbVid = document.getElementById("lbVid");
  let current = 0;
  let lastFocus = null;

  steps.forEach((s, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.setAttribute("aria-label", `Go to step ${i + 1}: ${s.dataset.title}`);
    d.addEventListener("click", () => go(i));
    dots.appendChild(d);
  });

  function go(i, fromHash) {
    i = Math.max(0, Math.min(total - 1, i));
    steps[current].classList.remove("is-active");
    steps[current].setAttribute("aria-hidden", "true");
    current = i;
    const s = steps[i];
    s.classList.add("is-active");
    s.removeAttribute("aria-hidden");
    s.scrollTop = 0;
    document.body.classList.toggle("on-navy", s.classList.contains("navy"));
    count.textContent = `${i + 1} / ${total}`;
    bar.style.width = `${((i + 1) / total) * 100}%`;
    name.textContent = `${i + 1} · ${s.dataset.title}`;
    prev.disabled = i === 0;
    next.disabled = i === total - 1;
    Array.from(dots.children).forEach((d, k) => { if (k === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
    const hash = `#step-${i + 1}`;
    if (!fromHash && location.hash !== hash) history.replaceState(null, "", hash);
  }

  prev.addEventListener("click", () => go(current - 1));
  next.addEventListener("click", () => go(current + 1));
  document.querySelectorAll("[data-go]").forEach((b) =>
    b.addEventListener("click", () => go(b.dataset.go === "next" ? current + 1 : 0))
  );

  document.addEventListener("keydown", (e) => {
    if (lb.classList.contains("open")) {
      if (e.key === "Escape") closeLb();
      return;
    }
    if (e.target.closest("[role=tablist]")) return;
    if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); go(current + 1); }
    else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(current - 1); }
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(total - 1);
  });

  // swipe (horizontal only, so vertical scrolling inside a step still works)
  let sx = 0, sy = 0;
  document.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (lb.classList.contains("open")) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // role tabs
  const tabs = Array.from(document.querySelectorAll(".role-tab"));
  function selectTab(t) {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute("aria-selected", on);
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        selectTab(n); n.focus();
      }
    });
  });

  // lightbox
  function openLb(src, cap) {
    lastFocus = document.activeElement;
    lbImg.classList.remove("wide");
    lbImg.onload = () => {
      const wide = lbImg.naturalWidth >= 1200;
      lbImg.classList.toggle("wide", wide);
      if (wide && window.matchMedia("(max-width: 900px)").matches) {
        lbCap.textContent = (cap || "") + " · swipe sideways to see the whole screen";
      }
    };
    lbVid.pause(); lbVid.hidden = true; lbImg.hidden = false;
    lbImg.src = src;
    lbImg.alt = cap || "Enlarged screen";
    lbCap.textContent = cap || "";
    lb.classList.add("open");
    lb.scrollTop = 0;
    lbClose.focus();
  }
  function openVid(src, poster, cap) {
    lastFocus = document.activeElement;
    lbImg.hidden = true; lbImg.removeAttribute("src");
    lbVid.hidden = false;
    if (lbVid.getAttribute("src") !== src) { lbVid.poster = poster || ""; lbVid.src = src; }
    lbCap.textContent = (cap || "") + (window.matchMedia("(max-width: 900px)").matches ? " Tap full screen ⛶ for the clearest view." : "");
    lb.classList.add("open");
    lb.scrollTop = 0;
    lbClose.focus();
    const p = lbVid.play(); if (p && p.catch) p.catch(() => {});
  }
  function closeLb() {
    lb.classList.remove("open");
    lbVid.pause();
    lbImg.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll("[data-zoom]").forEach((b) =>
    b.addEventListener("click", () => openLb(b.dataset.zoom, b.dataset.cap))
  );
  document.querySelectorAll("[data-video]").forEach((b) =>
    b.addEventListener("click", () => openVid(b.dataset.video, b.dataset.poster, b.dataset.cap))
  );
  lbClose.addEventListener("click", closeLb);
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });

  // start
  steps.forEach((s) => s.setAttribute("aria-hidden", "true"));
  const m = location.hash.match(/step-(\d+)/);
  current = 0;
  go(m ? parseInt(m[1], 10) - 1 : 0, true);
  window.addEventListener("hashchange", () => {
    const h = location.hash.match(/step-(\d+)/);
    if (h) go(parseInt(h[1], 10) - 1, true);
  });
})();
