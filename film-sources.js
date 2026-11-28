// Paths are relative to site/index.html. An empty path leaves the still in place.
window.SimpsonsFilm = {
  opening: { desktop: "assets/shot-04-scroll.mp4", mobile: "", webm: "assets/shot-04-scroll.webm" },
  claims: { desktop: "", mobile: "" },
  match: { desktop: "", mobile: "" },
  process: { desktop: "assets/process-intro.mp4", mobile: "" },
  faq: { desktop: "", mobile: "" },
  closing: { desktop: "", mobile: "" },
  preview: "assets/shot-04-scroll.mp4",
  master: ""
};

// Film homepage only. The original preview above uses its own sources.
window.SimpsonsChapteredFilm = {
  match: {
    home: "assets/shot-04-scroll.mp4",
    office: "assets/film-match-office.mp4",
    overlapStart: 2.76,
    overlapEnd: 3.35,
    homeOverlapStart: 2.02,
    homeOverlapEnd: 2.16,
    officeRegistrationX: [-.027, .047],
    officeRegistrationY: -.022,
    // Seconds and horizontal centre in source coordinates, sampled on the folder.
    homeFraming: [[0, .28], [.6, .28], [1.12, .35], [1.69, .61], [2.02, .685], [2.16, .718]],
    officeFraming: [[0, .74], [.65, .74], [1, .73], [1.65, .58], [2.35, .48], [3.5, .42], [5.95, .57]]
  }
};
