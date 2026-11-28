/* Simpsons Attorneys · "Chaptered film"
   Page-local behaviour. The engine (vendor/scrollcraft.js) is never edited: it runs
   the acts, cues, reveals, parallax and the two scrubbed clips. This file adds:
     1. the light/dark control           5. the process steps and folder
     2. the phone menu                   6. the peak: place follows the cut (signature)
     3. clips that play once on entry    7. a WhatsApp opening line
     4. the closing loop, paused offscreen 8. scrubbing when opened from disk */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fromDisk = location.protocol === "file:";

  /* 1 · light / dark ----------------------------------------------------- */
  const toggle = $("#theme-toggle");
  const paintToggle = () => {
    const dark = root.getAttribute("data-theme") === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  };
  toggle.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("simpsons-theme", next); } catch (e) {}
    paintToggle();
  });
  paintToggle();

  /* 2 · phone menu ------------------------------------------------------- */
  const bar = $("#bar");
  const menu = $("#menu-toggle");
  const closeMenu = (focus) => {
    bar.removeAttribute("data-open");
    menu.setAttribute("aria-expanded", "false");
    if (focus) menu.focus();
  };
  menu.hidden = false;
  menu.addEventListener("click", () => {
    const open = bar.toggleAttribute("data-open");
    menu.setAttribute("aria-expanded", String(open));
  });
  $("#bar-nav").addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bar.hasAttribute("data-open")) closeMenu(true); });

  /* 7 · WhatsApp opens with a first line, so nobody has to compose one -- */
  const opener = encodeURIComponent("Hello Simpsons Attorneys. I would like to ask about a possible claim.");
  $$("[data-wa]").forEach((a) => { a.href = "https://wa.me/27600194984?text=" + opener; });

  /* 3 + 4 · clips that play once on entry, and the closing loop ---------- */
  const phoneClip = $('.pause__clip');
  const clips = $$("video[data-once], video[data-loop]");
  const load = (v) => {
    if (v.src || reduce.matches) return;
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.src = v.dataset.src;
  };
  const seen = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting, intersectionRatio }) => {
      if (reduce.matches) return;
      if (isIntersecting) load(v);
      if (v === phoneClip) return;
      const visible = intersectionRatio >= 0.5;
      if (v.hasAttribute("data-loop")) {
        if (visible) v.play().then(() => v.classList.add("is-on")).catch(() => v.dispatchEvent(new Event("playbackunavailable"))); else v.pause();
      } else if (visible && !v.dataset.played) {
        v.dataset.played = "1";
        v.play().then(() => v.classList.add("is-on")).catch(() => v.dispatchEvent(new Event("playbackunavailable")));
      }
    });
  }, { threshold: [0, 0.5], rootMargin: "200px 0px" });
  clips.forEach((v) => {
    seen.observe(v);
    v.addEventListener("error", () => v.classList.remove("is-on"));
  });
  const applyReduced = () => { if (reduce.matches) { clips.forEach((v) => { v.pause(); v.classList.remove("is-on"); }); } };
  reduce.addEventListener("change", applyReduced);
  applyReduced();

  /* Let the footage drive the example when the reader stops. During continuous
     scroll, finish the exchange before the last part of the pinned view. */
  const phoneScene = $('#pause');
  const phoneStage = $('[data-sc-stage]', phoneScene);
  const phoneExchange = $('.pause__exchange');
  const phoneContent = $('.pause__content');
  const phoneDraft = $('[data-draft]', phoneExchange);
  const phoneSent = $('.pause__message--sent', phoneExchange);
  const phoneReply = $('.pause__message--reply', phoneExchange);
  const phoneTyping = $('.pause__typing', phoneExchange);
  const fullDraft = phoneDraft.textContent;
  phoneDraft.parentElement.dataset.fullDraft = fullDraft;
  const exchangeEnd = 3.28;
  let phoneFrame = 0;
  let phonePlaybackTimer = 0;
  let phoneTime = 0;
  let draftLength = fullDraft.length;

  function paintPhoneExchange(time) {
    phoneTime = time;
    const count = Math.floor(fullDraft.length * Math.min(1, Math.max(0, (time - .45) / 1.34)));
    let phase = 'settled';
    if (time < .27) phase = 'waiting';
    else if (time < 1.81) phase = 'typing';
    else if (time < exchangeEnd) phase = 'replying';
    if (phoneExchange.dataset.exchange !== phase) phoneExchange.dataset.exchange = phase;
    phoneExchange.toggleAttribute('inert', phase === 'waiting');
    if (draftLength !== count) {
      draftLength = count;
      phoneDraft.textContent = fullDraft.slice(0, count);
    }
    phoneSent.toggleAttribute('data-message-hidden', time < .44);
    phoneTyping.hidden = time < 1.81 || time >= 2.58;
    phoneReply.toggleAttribute('data-message-hidden', time < 2.58);
  }

  function settlePhoneExchange() {
    cancelAnimationFrame(phoneFrame);
    window.clearTimeout(phonePlaybackTimer);
    phoneFrame = 0;
    paintPhoneExchange(Infinity);
  }

  function watchPhonePlayback(previousTime = phoneClip.currentTime) {
    if (phoneTime >= exchangeEnd || reduce.matches) return;
    phonePlaybackTimer = window.setTimeout(() => {
      if (phoneTime >= exchangeEnd || reduce.matches) return;
      if (phoneClip.currentTime - previousTime < .05) settlePhoneExchange();
      else watchPhonePlayback();
    }, 2200);
  }

  function requestPhoneExchange() {
    if (!phoneFrame && phoneTime < exchangeEnd && !reduce.matches) {
      phoneFrame = requestAnimationFrame(animatePhoneExchange);
    }
  }

  function animatePhoneExchange() {
    phoneFrame = 0;
    const { top, height } = phoneScene.getBoundingClientRect();
    const travel = Math.max(0, height - phoneStage.clientHeight);
    if (travel && top < -travel) {
      settlePhoneExchange();
      return;
    }
    const scrollTime = travel ? Math.min(1, Math.max(0, -top) / (travel * .73)) * exchangeEnd : 0;
    const visibleTime = Math.max(phoneTime, phoneClip.currentTime, scrollTime);
    if (visibleTime > phoneTime) paintPhoneExchange(visibleTime);
    if (!phoneClip.paused && !phoneClip.ended) requestPhoneExchange();
  }

  if (!reduce.matches) paintPhoneExchange(0);
  phoneClip.addEventListener('playing', requestPhoneExchange);
  phoneClip.addEventListener('ended', settlePhoneExchange);
  phoneClip.addEventListener('error', settlePhoneExchange);
  reduce.addEventListener('change', () => {
    if (reduce.matches) settlePhoneExchange();
  });
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .98 || reduce.matches || phoneClip.dataset.played) return;
    phoneClip.dataset.played = '1';
    load(phoneClip);
    watchPhonePlayback();
    phoneClip.play().then(() => phoneClip.classList.add('is-on')).catch(settlePhoneExchange);
  }, { threshold: .98 }).observe(phoneContent);
  window.addEventListener('scroll', requestPhoneExchange, { passive: true });

  /* 5 · The held folder follows the step that reaches the reading area. */
  const process = $("#process");
  const processViewer = $(".process__viewer", process);
  const compactProcess = matchMedia("(max-width: 860px)");
  const folder = $("#folder", process);
  const processFilm = $(".folder__film", folder);
  const folderControls = $(".folder__controls", process);
  const turn = $("#folder-turn", process);
  const replay = $(".folder__replay", process);
  const steps = $$(".step", process);
  let processFrame = 0;
  let readingStep = 0;
  let introRequest = null;
  let introPlayed = false;
  let introActive = false;
  let drag = null;

  const updateProcessControl = () => {
    replay.hidden = reduce.matches || Boolean(processFilm.error);
    replay.textContent = introActive ? "Skip intro" : introPlayed ? "Replay intro" : "Play intro";
  };
  const showModel = () => {
    introActive = false;
    introRequest = null;
    processFilm.pause();
    folder.classList.remove("is-playing");
    updateProcessControl();
  };
  const selectStep = (step) => {
    steps.forEach((button) => button.setAttribute("aria-pressed", String(button === step)));
    folder.dataset.step = step.dataset.step;
  };
  const turnFolder = (value) => {
    const angle = Math.round(Math.max(Number(turn.min), Math.min(Number(turn.max), value)));
    turn.value = angle;
    turn.setAttribute("aria-valuetext", angle === 0 ? "Centred" : Math.abs(angle) + " degrees " + (angle < 0 ? "left" : "right"));
    folder.style.setProperty("--folder-yaw", angle + "deg");
  };
  const playIntro = () => {
    if (reduce.matches || processFilm.error) return;
    introActive = true;
    updateProcessControl();
    load(processFilm);
    processFilm.currentTime = 0;
    const request = processFilm.play();
    introRequest = request;
    request.catch(() => {
      if (introRequest === request) showModel();
    });
  };

  function processStepInView(headerBottom) {
    const readerTop = compactProcess.matches ?
      Math.max(headerBottom, Math.min(innerHeight, processViewer.getBoundingClientRect().bottom)) : headerBottom;
    const readerRatio = compactProcess.matches ? .52 : .56;
    const readerLine = readerTop + (innerHeight - readerTop) * readerRatio;
    const nextStep = steps.findLastIndex((step) => {
      const bounds = step.getBoundingClientRect();
      return bounds.top + bounds.height / 2 <= readerLine;
    });
    return Math.max(0, nextStep);
  }

  function updateProcessStory() {
    processFrame = 0;
    if (reduce.matches) return;
    const chapter = process.getBoundingClientRect();
    const headerBottom = bar.getBoundingClientRect().bottom;
    if (chapter.top >= innerHeight || chapter.bottom <= headerBottom) return;
    const next = processStepInView(headerBottom);
    if (next === readingStep) return;
    readingStep = next;
    if (introActive) showModel();
    selectStep(steps[readingStep]);
  }

  function requestProcessStory() {
    if (!processFrame) processFrame = requestAnimationFrame(updateProcessStory);
  }

  function exposeProcessStep(step) {
    if (reduce.matches || !compactProcess.matches) return;
    const card = step.getBoundingClientRect();
    const viewer = processViewer.getBoundingClientRect();
    if (card.top >= viewer.bottom + 8 && card.bottom <= innerHeight - 8) return;
    const stickyTop = parseFloat(getComputedStyle(processViewer).top);
    const readingTop = Math.min(stickyTop + viewer.height + 8, innerHeight - card.height - 8);
    window.scrollBy({ top: card.top - readingTop, behavior: "instant" });
  }

  function exposeProcessFocus(control) {
    if (control.matches(".step") && compactProcess.matches && !reduce.matches) {
      exposeProcessStep(control);
      return;
    }
    const bounds = control.getBoundingClientRect();
    const visibleTop = bar.getBoundingClientRect().bottom + 8;
    const visibleBottom = innerHeight - 8;
    const shift = Math.min(0, bounds.top - visibleTop) + Math.max(0, bounds.bottom - visibleBottom);
    // An instant scroll also clears a pending native scroll when the control already fits.
    window.scrollBy({ top: shift, behavior: "instant" });
  }

  function setProcessMotion() {
    process.classList.toggle("is-scroll-led", !reduce.matches);
    if (reduce.matches) showModel();
    readingStep = -1;
    updateProcessControl();
    requestProcessStory();
  }

  folderControls.hidden = false;
  folder.classList.add("is-interactive");
  steps.forEach((step) => { step.disabled = false; });
  turnFolder(0);
  setProcessMotion();
  window.addEventListener("scroll", requestProcessStory, { passive: true });
  window.addEventListener("resize", requestProcessStory, { passive: true });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && introActive) showModel();
  }).observe(folder);
  processFilm.addEventListener("playing", () => {
    if (introActive) {
      introPlayed = true;
      folder.classList.add("is-playing");
    }
  });
  processFilm.addEventListener("ended", showModel);
  processFilm.addEventListener("error", showModel);
  reduce.addEventListener("change", setProcessMotion);
  replay.addEventListener("click", () => {
    if (introActive) showModel(); else playIntro();
  });
  steps.forEach((step) => step.addEventListener("click", () => {
    showModel();
    if (step.matches(":focus-visible")) exposeProcessFocus(step);
    else exposeProcessStep(step);
    readingStep = processStepInView(bar.getBoundingClientRect().bottom);
    selectStep(step);
  }));
  process.addEventListener("focusin", (event) => {
    const control = event.target;
    if (!control.matches(":focus-visible")) return;
    requestAnimationFrame(() => {
      if (document.activeElement === control) exposeProcessFocus(control);
    });
  });
  turn.addEventListener("input", () => {
    showModel();
    turnFolder(Number(turn.value));
  });
  folder.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, angle: Number(turn.value) };
    folder.setPointerCapture(event.pointerId);
  });
  folder.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    const delta = event.clientX - drag.x;
    if (!folder.classList.contains("is-dragging")) {
      if (Math.abs(delta) < 5) return;
      showModel();
      folder.classList.add("is-dragging");
    }
    turnFolder(drag.angle + delta * (Number(turn.max) - Number(turn.min)) / folder.clientWidth);
  });
  folder.addEventListener("lostpointercapture", () => {
    drag = null;
    folder.classList.remove("is-dragging");
  });

  /* Match cut: Scroll Craft pins the stage. The playhead drives two separate
     takes and a seam sampled from the moving edge of the home folder. */
  const matchAct = $('#team');
  const matchStage = $('[data-sc-stage]', matchAct);
  const matchHeader = $('#bar');
  const matchPicture = $('.match-picture', matchStage);
  const homeAngle = $('[data-angle="home"] video', matchStage);
  const officeAngle = $('[data-angle="office"] video', matchStage);
  const matchLocations = $('.peak__locations', matchStage);
  const matchButtons = $$('[data-location]', matchLocations);
  const matchCaptions = $$('[data-place-caption]', matchStage);
  const matchSources = window.SimpsonsChapteredFilm.match;
  const compactMatch = matchMedia('(max-width: 860px)');
  const clamp = (value) => Math.min(1, Math.max(0, value));
  const smooth = (value) => {
    const part = clamp(value);
    return part * part * (3 - 2 * part);
  };
  const officeLength = 6;
  const matchLength = matchSources.overlapStart + officeLength;
  let matchProgress = 0;
  let requestedFrame = 0;
  let manualPlace = '';
  let matchLoaded = false;

  function seekAngle(video, seconds) {
    if (!video.seeking && video.readyState && Number.isFinite(video.duration)) {
      const target = Math.min(Math.max(0, seconds), video.duration - .045);
      if (Math.abs(video.currentTime - target) > .024) video.currentTime = target;
    }
  }

  function folderCentre(framing, seconds) {
    for (let i = 1; i < framing.length; i++) {
      const [end, right] = framing[i];
      if (seconds <= end) {
        const [start, left] = framing[i - 1];
        return left + (right - left) * smooth((seconds - start) / (end - start));
      }
    }
    return framing[framing.length - 1][1];
  }

  function paintMatch(progress) {
    matchStage.toggleAttribute('data-close-up', progress >= .135);
    const time = progress * matchLength;
    const officeTime = time - matchSources.overlapStart;
    const phase = clamp(officeTime /
      (matchSources.overlapEnd - matchSources.overlapStart));
    const homeTime = officeTime < 0 ? time * matchSources.homeOverlapStart / matchSources.overlapStart :
      matchSources.homeOverlapStart + phase * (matchSources.homeOverlapEnd - matchSources.homeOverlapStart);
    const width = Math.max(1, matchPicture.clientWidth);
    const height = Math.max(1, matchPicture.clientHeight);
    const homeReady = !reduce.matches && homeAngle.parentElement.classList.contains('has-frame');
    const officeReady = !reduce.matches && officeAngle.parentElement.classList.contains('has-frame');
    const moving = homeReady && officeReady;
    const registration = moving ? smooth((officeTime + .42) / .42) *
      (1 - smooth((time - matchSources.overlapEnd) / .76)) : 0;
    const nativeWidth = Math.max(width, height * 16 / 9);
    const nativeHeight = Math.max(height, width * 9 / 16);
    // Leave enough crop to line up the takes without exposing their edges.
    const [firstOffset, lastOffset] = matchSources.officeRegistrationX;
    const horizontalOffset = firstOffset + phase * (lastOffset - firstOffset);
    const minimumWidth = width / (1 - Math.abs(horizontalOffset) - .018);
    const minimumHeight = height / (1 - 2 * Math.abs(matchSources.officeRegistrationY) - .01);
    const registrationZoom = Math.max(1, minimumWidth / nativeWidth, minimumHeight / nativeHeight);
    const zoom = 1 + registration * (registrationZoom - 1);
    const projectedWidth = nativeWidth * zoom;
    const projectedHeight = nativeHeight * zoom;
    const excess = Math.max(1, projectedWidth - width);
    const verticalExcess = Math.max(1, projectedHeight - height);
    const homeCentre = folderCentre(matchSources.homeFraming, homeReady ? homeTime : 0);
    const officeCentre = folderCentre(matchSources.officeFraming, officeReady ? officeTime : 0);
    const homeCrop = clamp((homeCentre * projectedWidth - width / 2) / excess);
    const naturalOfficeCrop = clamp((officeCentre * projectedWidth - width / 2) / excess);
    const alignedOfficeCrop = clamp(homeCrop - horizontalOffset * projectedWidth / excess);
    const officeCrop = naturalOfficeCrop + (alignedOfficeCrop - naturalOfficeCrop) * registration;
    const alignedOfficeY = clamp(.5 - matchSources.officeRegistrationY * projectedHeight / verticalExcess);
    const officeY = .5 + (alignedOfficeY - .5) * registration;
    matchStage.style.setProperty('--room-zoom', zoom.toFixed(4));
    matchStage.style.setProperty('--home-camera', (homeCrop * 100).toFixed(2) + '%');
    matchStage.style.setProperty('--office-camera', (officeCrop * 100).toFixed(2) + '%');
    matchStage.style.setProperty('--office-camera-y', (officeY * 100).toFixed(2) + '%');
    // Follow the moving front edge while it still fits in the outgoing frame.
    const lip = .927 + .038 * phase;
    const visibleLip = clamp((lip * projectedWidth - excess * homeCrop) / width);
    const edge = moving ? phase * (visibleLip + phase * (1 - visibleLip)) : Number(phase >= .5);
    matchStage.style.setProperty('--room-edge', (edge * 100).toFixed(2) + '%');
    const cutting = edge > 0 && edge < 1;
    if (cutting) {
      const left = homeCrop * (projectedWidth - width);
      const top = (projectedHeight - height) / 2;
      // The new room can pass behind the subject, but cannot bisect it.
      matchStage.style.setProperty('--matte-size', projectedWidth.toFixed(1) + 'px ' + projectedHeight.toFixed(1) + 'px');
      matchStage.style.setProperty('--matte-position', (-left).toFixed(1) + 'px ' + (-top).toFixed(1) + 'px');
    }
    const place = cutting ? 'transfer' : edge >= 1 ? 'office' : 'home';
    if (place !== matchStage.dataset.place) {
      matchStage.dataset.place = place;
      matchButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.location === place));
      });
      matchCaptions.forEach((caption) => { caption.hidden = caption.dataset.placeCaption !== place; });
    }
    matchStage.toggleAttribute('data-cutting', cutting);
    matchStage.toggleAttribute('data-office-visible', edge > 0);
    if (!reduce.matches) {
      seekAngle(homeAngle, homeTime);
      seekAngle(officeAngle, officeTime);
    }
  }

  function updateMatch() {
    requestedFrame = 0;
    const bounds = matchAct.getBoundingClientRect();
    const stageBounds = matchStage.getBoundingClientRect();
    const lead = stageBounds.height * .18;
    const travel = Math.max(1, bounds.height - stageBounds.height);
    const timeline = clamp((lead - bounds.top) / (travel + lead));
    const leaving = reduce.matches ? 0 : Math.max(0, -stageBounds.top);
    matchStage.style.setProperty('--frame-hold', (leaving / 2).toFixed(1) + 'px');
    if (leaving) {
      const visibleHeight = stageBounds.bottom - matchHeader.getBoundingClientRect().bottom;
      const spaceForCopy = compactMatch.matches ? 205 : 40;
      const minimumWidth = compactMatch.matches ? 230 : 570;
      const filmWidth = Math.max(minimumWidth, (visibleHeight - spaceForCopy) * 16 / 9);
      matchStage.style.setProperty('--film-width-limit', filmWidth.toFixed(1) + 'px');
    } else {
      matchStage.style.removeProperty('--film-width-limit');
    }
    let target = timeline;
    if (manualPlace) target = manualPlace === 'office' ? .62 : .05;
    else if (reduce.matches) target = 0;
    matchProgress += (target - matchProgress) * (manualPlace || reduce.matches ? 1 : .24);
    if (Math.abs(matchProgress - target) < .004) matchProgress = target;
    paintMatch(matchProgress);
    if (matchProgress !== target || homeAngle.seeking || officeAngle.seeking) requestMatch();
  }

  function requestMatch() {
    if (!requestedFrame) requestedFrame = requestAnimationFrame(updateMatch);
  }

  function loadMatch() {
    if (reduce.matches || matchLoaded) return;
    matchLoaded = true;
    for (const [video, url] of [[homeAngle, matchSources.home], [officeAngle, matchSources.office]]) {
      video.addEventListener('loadeddata', () => {
        video.parentElement.classList.add('has-frame');
        requestMatch();
      }, { once: true });
      video.addEventListener('error', () => {
        video.parentElement.classList.remove('has-frame');
        requestMatch();
      });
      if (fromDisk) {
        video.src = url;
      } else {
        fetch(url).then((response) => {
          if (!response.ok) throw new Error('Match footage unavailable');
          return response.blob();
        }).then((bytes) => { video.src = URL.createObjectURL(bytes); }).catch(() => { video.src = url; });
      }
    }
    requestMatch();
  }

  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) loadMatch();
  }, { rootMargin: '1250px 0px' }).observe(matchAct);
  function resumeMatchOnScroll() {
    if (!reduce.matches && manualPlace) {
      manualPlace = '';
      requestMatch();
    }
  }
  window.addEventListener('wheel', resumeMatchOnScroll, { passive: true });
  window.addEventListener('touchmove', resumeMatchOnScroll, { passive: true });
  window.addEventListener('hashchange', resumeMatchOnScroll);
  const matchScrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
  window.addEventListener('keydown', (event) => {
    if (matchScrollKeys.has(event.key) || (event.key === ' ' && event.target === document.body)) {
      resumeMatchOnScroll();
    }
  });
  // Focus can scroll to the team and back. Keep the selected take until deliberate navigation.
  window.addEventListener('scroll', requestMatch, { passive: true });
  window.addEventListener('resize', requestMatch, { passive: true });
  reduce.addEventListener('change', () => {
    if (reduce.matches) manualPlace = '';
    else if (matchAct.getBoundingClientRect().top < innerHeight + 1250) loadMatch();
    requestMatch();
  });
  matchButtons.forEach((button) => button.addEventListener('click', () => {
    manualPlace = button.dataset.location;
    loadMatch();
    requestMatch();
  }));
  matchLocations.hidden = false;
  requestMatch();


  /* 8 · opened from disk: the engine fetches clips as blobs, which file://
     refuses, so drive the two scrubbed clips directly from act progress. ---- */
  if (fromDisk && !reduce.matches) {
    $$("video[data-sc-scrub]").forEach((v) => {
      const act = v.closest("[data-sc-act]");
      const host = v.closest("[data-sc-stage]") || act;
      const small = matchMedia("(max-width: 860px)").matches;
      v.muted = true; v.playsInline = true; v.preload = "auto";
      v.src = (small && v.dataset.scSrcMobile) || v.dataset.scSrc;
      v.addEventListener("loadeddata", () => { host.classList.add("sc-has-clip"); v.classList.add("sc-has-clip"); }, { once: true });
      const drive = () => {
        if (v.readyState >= 1 && v.duration) {
          const r = act.getBoundingClientRect();
          const span = r.height + innerHeight;           // the stage's whole visible life
          const p = Math.min(1, Math.max(0, (innerHeight - r.top) / span));
          const t = p * (v.duration - 0.05);
          if (Math.abs(v.currentTime - t) > 0.03) v.currentTime = t;
        }
        requestAnimationFrame(drive);
      };
      requestAnimationFrame(drive);
    });
  }

  /* The portraits share one elliptical track and hold while in use. */
  const portraits = $('[data-portrait-carousel]');
  const portraitStage = $('.people__grid', portraits);
  const portraitCards = $$('.people__card', portraits);
  const portraitControls = $('.people__controls', portraits);
  const portraitPause = $('[data-portrait-pause]', portraits);
  const portraitAnnouncement = $('.people__announcement', portraits);
  const portraitProfiles = $$('[data-bio-index]', portraits);
  const portraitSpacing = 2 * Math.PI / portraitCards.length;
  let portraitPhase = 0;
  let portraitRadius = 0;
  let portraitTrackDepth = 0;
  let portraitFront = 0;
  let portraitFrame = 0;
  let portraitPrevious = null;
  let portraitsVisible = false;
  let portraitsHovered = false;
  let portraitsFocused = false;
  let portraitsPaused = false;
  let portraitSelection = null;
  let visibleProfile = -1;
  let portraitPointer = null;
  let portraitHoverOrigin = null;
  let queuedPortrait = -1;
  let portraitHoverTimer = 0;

  function showPortraitProfile(index) {
    if (visibleProfile === index) return;
    visibleProfile = index;
    portraitProfiles.forEach((profile, i) => { profile.hidden = i !== index; });
    portraitCards.forEach((card, i) => {
      $('[data-portrait-choice]', card).setAttribute('aria-pressed', String(i === index));
    });
  }

  function centrePortrait(index, announce = false) {
    if (portraitSelection?.index === index) return;
    const ideal = -index * portraitSpacing;
    const difference = Math.atan2(Math.sin(ideal - portraitPhase), Math.cos(ideal - portraitPhase));
    if (reduce.matches || Math.abs(difference) < .001) {
      portraitSelection = null;
      portraits.removeAttribute('data-orbit-selecting');
      portraitPhase = ideal;
      paintPortraits();
    } else {
      portraitSelection = { index, start: portraitPhase, difference, time: performance.now() };
      portraits.setAttribute('data-orbit-selecting', '');
    }
    showPortraitProfile(index);
    if (announce) portraitAnnouncement.textContent = $('h3', portraitProfiles[index]).textContent;
    syncPortraits();
  }

  function paintPortraits() {
    let frontDepth = -Infinity;
    for (const [index, card] of portraitCards.entries()) {
      const angle = portraitPhase + index * portraitSpacing;
      const horizontal = Math.sin(angle);
      const depth = (Math.cos(angle) + 1) / 2;
      card.style.setProperty('--orbit-x', (horizontal * portraitRadius).toFixed(2) + 'px');
      card.style.setProperty('--orbit-y', (portraitTrackDepth * (depth - .5)).toFixed(2) + 'px');
      card.style.setProperty('--orbit-tilt', (horizontal * 3).toFixed(2) + 'deg');
      card.style.setProperty('--orbit-scale', (.86 + .14 * depth).toFixed(4));
      card.style.zIndex = String(10 + Math.round(depth * 1000));
      if (depth > frontDepth) {
        frontDepth = depth;
        portraitFront = index;
      }
    }
    portraitCards.forEach((card, index) => card.toggleAttribute('data-front', portraitFront === index));
    showPortraitProfile(portraitSelection ? portraitSelection.index : portraitFront);
  }

  function portraitsCanTurn() {
    return portraitsVisible && !portraitsHovered && !portraitsFocused &&
      !portraitsPaused && !reduce.matches && !document.hidden;
  }

  function tickPortraits(time) {
    portraitFrame = 0;
    if (portraitSelection) {
      const selection = portraitSelection;
      const elapsed = reduce.matches ? 1 : Math.min(1, (time - selection.time) / 435);
      portraitPhase = selection.start + selection.difference * (1 - (1 - elapsed) ** 3);
      if (elapsed >= 1) {
        portraitSelection = null;
        portraits.removeAttribute('data-orbit-selecting');
      }
      paintPortraits();
      portraitPrevious = null;
      syncPortraits();
      return;
    }
    if (!portraitsCanTurn()) {
      portraitPrevious = null;
      return;
    }
    if (portraitPrevious !== null) {
      const frameDuration = Math.min(50, time - portraitPrevious);
      portraitPhase = (portraitPhase - frameDuration * 2 * Math.PI / 40000) % (2 * Math.PI);
      paintPortraits();
    }
    portraitPrevious = time;
    portraitFrame = requestAnimationFrame(tickPortraits);
  }

  function syncPortraits() {
    const turning = !portraitSelection && portraitsCanTurn();
    portraits.toggleAttribute('data-orbit-running', turning);
    if (portraitSelection || turning) {
      if (!portraitFrame) portraitFrame = requestAnimationFrame(tickPortraits);
    } else {
      cancelAnimationFrame(portraitFrame);
      portraitFrame = 0;
      portraitPrevious = null;
    }
  }

  function sizePortraits() {
    const width = portraitStage.clientWidth;
    const wide = width >= 500;
    const card = portraitCards[0];
    portraitRadius = Math.max(0, Math.min(width * (wide ? .32 : .36), (width - card.offsetWidth) / 2 - (wide ? 16 : 5)));
    portraitTrackDepth = Math.max(0, portraitStage.clientHeight - card.offsetHeight * .86 - 30);
    const trackCentre = portraitStage.clientHeight - 16 - portraitTrackDepth / 2;
    portraitStage.style.setProperty('--track-radius', portraitRadius + 'px');
    portraitStage.style.setProperty('--track-depth', portraitTrackDepth + 'px');
    portraitStage.style.setProperty('--track-centre', trackCentre + 'px');
    paintPortraits();
  }

  portraits.setAttribute('data-orbit-ready', '');
  portraitCards.forEach((card) => { $('[data-portrait-choice]', card).disabled = false; });
  portraitControls.hidden = false;
  portraitPause.hidden = reduce.matches;
  sizePortraits();
  new ResizeObserver(sizePortraits).observe(portraitStage);
  new IntersectionObserver(([entry]) => {
    portraitsVisible = entry.intersectionRatio >= .24;
    if (portraitsVisible && matchMedia('(hover: hover)').matches) portraitsHovered = portraits.matches(':hover');
    syncPortraits();
  }, { threshold: .24 }).observe(portraitStage);

  portraits.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      portraitsHovered = true;
      syncPortraits();
    }
  });
  function cancelPortraitHover() {
    clearTimeout(portraitHoverTimer);
    queuedPortrait = -1;
  }

  portraitStage.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    portraitPointer = { x: event.clientX, y: event.clientY };
    const button = event.target.closest('[data-portrait-choice]');
    const distance = portraitHoverOrigin
      ? Math.hypot(portraitHoverOrigin.x - portraitPointer.x, portraitHoverOrigin.y - portraitPointer.y)
      : Infinity;
    if (!button || portraitSelection || distance < 32) {
      cancelPortraitHover();
      return;
    }
    const index = Number(button.dataset.portraitChoice);
    if (index === queuedPortrait) return;
    cancelPortraitHover();
    queuedPortrait = index;
    const dwell = portraitHoverOrigin ? 320 : 210;
    portraitHoverTimer = setTimeout(() => {
      const point = portraitPointer;
      const target = point && document.elementFromPoint(point.x, point.y)?.closest('[data-portrait-choice]');
      if (portraitsHovered && target === button) {
        portraitHoverOrigin = point;
        portraits.setAttribute('data-orbit-hover-selected', '');
        centrePortrait(index);
      }
      queuedPortrait = -1;
    }, dwell);
  });
  portraits.addEventListener('pointerleave', () => {
    cancelPortraitHover();
    portraitPointer = null;
    portraitHoverOrigin = null;
    portraits.removeAttribute('data-orbit-hover-selected');
    portraitsHovered = false;
    syncPortraits();
  });
  portraits.addEventListener('focusin', (event) => {
    portraitsFocused = true;
    const button = event.target.closest('[data-portrait-choice]');
    if (button) centrePortrait(Number(button.dataset.portraitChoice), true);
    syncPortraits();
  });
  portraits.addEventListener('focusout', (event) => {
    if (!portraits.contains(event.relatedTarget)) { portraitsFocused = false; syncPortraits(); }
  });
  portraitPause.addEventListener('click', () => {
    portraitsPaused = !portraitsPaused;
    portraitPause.textContent = portraitsPaused ? 'Play rotation' : 'Pause rotation';
    if (!portraitsPaused) {
      portraitsFocused = false;
      portraitsHovered = portraitStage.matches(':hover');
    }
    syncPortraits();
  });
  portraits.addEventListener('click', (event) => {
    const button = event.target.closest('[data-portrait-choice]');
    if (button) centrePortrait(Number(button.dataset.portraitChoice), true);
  });
  $$('[data-portrait-direction]', portraitControls).forEach((button) => {
    button.addEventListener('click', () => {
      const current = portraitSelection?.index ?? portraitFront;
      const next = (current + Number(button.dataset.portraitDirection) + portraitCards.length) % portraitCards.length;
      centrePortrait(next, true);
    });
  });
  reduce.addEventListener('change', () => {
    portraitPause.hidden = reduce.matches;
    syncPortraits();
  });
  document.addEventListener('visibilitychange', syncPortraits);

  window.ScrollCraft?.mount(document.body);
})();
