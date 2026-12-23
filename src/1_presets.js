    // =====================================================================================
    //  1. ELEMENT TYPES AND PRESETS
    // =====================================================================================
    // An element is a plain object. Lengths are pixels in a 1080p frame, angles are degrees.
    //   t  type          n  name            h  hidden
    //   b  brightness %  s  size            d  place on the axis, %: 0 = light, 100 = center, 200 = mirrored
    //   c  color         c2 outer color     r  rotation   ar  1 = turns with the axis   x, y  shift
    //   k  count / sides v  variation %     e  softness %  w  thickness / aspect %       g  arc, degrees
    //   m  rainbow %     a  shimmer %       sd random seed
    //   tr trigger: 0 off, 1 near the frame edge, 2 near the center   tg range %   tb brightness %   ts scale %

    var DEF = { b: 50, s: 400, d: 0, c: "#ffffff", c2: "#ffffff", r: 0, ar: 0, x: 0, y: 0, k: 0, v: 0, e: 50, w: 20, g: 360, m: 0, a: 0, sd: 1, tr: 0, tg: 30, tb: 200, ts: 100, h: 0 };
    // [id, label, defaults, settings the editor shows, label of k]
    var TYPES = [
        ["glow", "Glow", { b: 70, s: 900, e: 60, w: 100, c: "#fff1dc", c2: "#ff8a3c" }, "b s e w r c c2"],
        ["streak", "Streak", { b: 80, s: 1800, w: 2, k: 1, c: "#dcebff", c2: "#2f7dff" }, "b s w k v r ar c c2 a", "Lines"],
        ["ring", "Ring", { b: 35, s: 520, w: 12, m: 40, c: "#ffd9a8" }, "b s w m c"],
        ["hoop", "Hoop", { b: 40, s: 1100, w: 8, g: 130, ar: 1, m: 80, c: "#ffffff" }, "b s w g m r ar c"],
        ["iris", "Iris", { b: 30, s: 160, d: 130, k: 6, e: 20, w: 35, c: "#8fd0ff" }, "b s k e w m r ar c c2", "Sides"],
        ["multi", "Multi-Iris", { b: 22, s: 130, d: 110, k: 8, v: 70, e: 20, w: 40, c: "#ffb46b", c2: "#5fb4ff", g: 0 }, "b s k v e w g c c2 sd", "Count"],
        ["glint", "Glint", { b: 80, s: 700, k: 6, w: 3, v: 0, c: "#fff6e6", c2: "#ffb066" }, "b s k w v r a c c2 sd", "Rays"],
        ["spikes", "Spike Ball", { b: 45, s: 620, k: 90, w: 60, v: 70, a: 30, c: "#ffe9cf", c2: "#ff9a4a" }, "b s k w v r a c c2 sd", "Rays"],
        ["shimmer", "Shimmer", { b: 35, s: 900, k: 120, w: 40, v: 60, a: 80, c: "#fff0dc", c2: "#ffb070" }, "b s k w v r a c c2 sd", "Rays"],
        ["sparkle", "Sparkle", { b: 60, s: 520, k: 70, w: 30, v: 70, a: 50, c: "#fff3df", c2: "#ffb56b" }, "b s k w v r a c c2 sd", "Count"],
        ["caustic", "Caustic", { b: 35, s: 300, d: 160, w: 28, ar: 1, c: "#ffd08a", c2: "#ff6a2a" }, "b s w r ar c c2"],
        ["orbs", "Lens Orbs", { b: 30, s: 1100, k: 45, w: 60, v: 70, c: "#ffd6a6", c2: "#ff9a5a" }, "b s k w v c c2 sd", "Count"]
    ];
    var TYPE = {}; TYPES.forEach(function (t) { TYPE[t[0]] = { id: t[0], label: t[1], def: t[2], ui: t[3].split(" "), k: t[4] || "Count" }; });

    function el(t, o) { var x = { t: t }, k, d = TYPE[t].def; for (k in DEF) x[k] = DEF[k]; for (k in d) x[k] = d[k]; for (k in o) x[k] = o[k]; if (!x.n) x.n = TYPE[t].label; return x; }

    // Short forms used by the presets below
    function glow(s, b, c, c2, o) { return ext({ t: "glow", s: s, b: b, c: c, c2: c2 || c }, o); }
    function streak(s, w, b, c, c2, o) { return ext({ t: "streak", s: s, w: w, b: b, c: c, c2: c2 || c }, o); }
    function iris(d, s, b, c, o) { return ext({ t: "iris", d: d, s: s, b: b, c: c, c2: c }, o); }
    function multi(k, s, b, c, c2, sd, o) { return ext({ t: "multi", k: k, s: s, b: b, c: c, c2: c2, sd: sd }, o); }
    function ray(t, k, s, b, c, c2, o) { return ext({ t: t, k: k, s: s, b: b, c: c, c2: c2 || c }, o); }
    function ext(a, o) { for (var k in o || {}) a[k] = o[k]; return a; }
    var EDGE = { tr: 1, tg: 35, tb: 200, ts: 160 };          // flares up as the light gets to the frame edge

    var PRE = [
        // ---------------------------------------------------------------- Natural
        ["Golden Hour", "Natural", [glow(1700, 45, "#ffb765", "#ff6a1f", EDGE), glow(420, 90, "#fff3da", "#ffb14d"), ray("glint", 8, 820, 60, "#fff0d0", "#ff9d3a", { v: 45, w: 3 }), ray("shimmer", 110, 900, 26, "#ffe2b8", "#ff9440"), { t: "ring", s: 640, b: 20, c: "#ffbe7a", m: 40 }, multi(9, 130, 20, "#ff9a4a", "#ffd27a", 4), iris(165, 300, 14, "#ff8a4a", { k: 0 }), { t: "hoop", d: 190, s: 760, b: 24, g: 120, m: 90 }]],
        ["Noon Sun", "Natural", [glow(1500, 42, "#fff6e6", "#8fb8ff", EDGE), glow(460, 100, "#ffffff", "#fff0cf"), ray("glint", 6, 1100, 70, "#ffffff", "#ffe7b8", { w: 4, r: 15 }), ray("spikes", 80, 560, 34, "#ffffff", "#ffdca0"), multi(7, 110, 18, "#a8e0b0", "#ffc48a", 11), iris(145, 210, 16, "#8fd8c0"), iris(180, 340, 10, "#9fb6ff"), { t: "hoop", d: 0, s: 1000, b: 14, g: 360, ar: 0, m: 100, w: 6 }]],
        ["Winter Sun", "Natural", [glow(1800, 40, "#dfeaff", "#6f9dff"), glow(380, 95, "#ffffff", "#cfe0ff"), { t: "ring", s: 900, b: 26, w: 7, m: 60, c: "#e8f1ff" }, ray("glint", 4, 900, 45, "#ffffff", "#a9c6ff", { w: 3 }), multi(6, 90, 14, "#bcd6ff", "#e8f2ff", 21)]],
        ["Sunset Haze", "Natural", [glow(2400, 50, "#ff8f52", "#c2264f", EDGE), glow(900, 45, "#ffc27a", "#ff5a2a"), glow(300, 95, "#fff0d0", "#ffa04a"), streak(1500, 6, 30, "#ffb070", "#ff4a3a"), iris(130, 240, 14, "#ff6a5a", { k: 0 }), iris(175, 420, 9, "#d85aa0", { k: 0 })]],
        ["Through Trees", "Natural", [glow(1100, 45, "#ffe9b0", "#a6c85a"), glow(260, 90, "#fffbe6", "#ffe28a"), ray("shimmer", 70, 1500, 50, "#fff3c8", "#d6d878", { a: 100, v: 90, w: 70 }), ray("spikes", 40, 900, 35, "#fff6d8", "#e8d070", { v: 90 }), { t: "orbs", s: 1000, b: 22, c: "#e8f0a0", c2: "#9ac060", k: 40 }]],
        ["Moonlight", "Natural", [glow(1300, 30, "#cfdcff", "#4a68b8"), glow(300, 70, "#f4f8ff", "#a9c0f0"), { t: "ring", s: 760, b: 16, w: 20, m: 25, c: "#c8d8ff" }, iris(150, 180, 9, "#8aa6e8", { k: 0 })]],
        // ---------------------------------------------------------------- Cinematic
        ["Anamorphic Blue", "Cinematic", [glow(900, 40, "#8fc0ff", "#1f55ff"), glow(240, 100, "#ffffff", "#9fc8ff"), streak(3200, 1.2, 100, "#e6f2ff", "#1e6bff", { tr: 1, tb: 130, ts: 130 }), streak(1500, 4, 45, "#5fa0ff", "#0a3cff"), iris(125, 90, 26, "#4f8cff", { k: 0, w: 60 }), iris(160, 190, 16, "#2f6cff", { k: 0 }), iris(200, 300, 13, "#4a7cff", { k: 0 })]],
        ["Anamorphic Gold", "Cinematic", [glow(900, 42, "#ffcf8a", "#ff7a1a"), glow(240, 100, "#ffffff", "#ffd49a"), streak(3000, 1.3, 95, "#fff3dc", "#ff8a1e"), streak(1300, 4, 42, "#ffb860", "#ff5a0a"), multi(5, 100, 18, "#ffae5a", "#ff6a3a", 7, { k: 5 }), iris(185, 260, 13, "#ff9a4a", { k: 0 })]],
        ["Blockbuster", "Cinematic", [glow(1300, 45, "#a8d0ff", "#2a5cff", EDGE), glow(320, 100, "#ffffff", "#c8e0ff"), streak(3600, 1, 100, "#ffffff", "#3a80ff"), streak(2000, 0.8, 50, "#a0ccff", "#2a60ff", { y: 26 }), ray("glint", 10, 620, 50, "#f0f7ff", "#80b0ff", { v: 50 }), { t: "hoop", d: 180, s: 1100, b: 30, g: 110, m: 100 }, multi(10, 110, 20, "#5f9cff", "#ff9a5a", 15), { t: "orbs", s: 1200, b: 18, c: "#9cc4ff", c2: "#4a7cff" }]],
        ["Film Projector", "Cinematic", [glow(1600, 48, "#fff0d8", "#c89a60"), glow(520, 100, "#ffffff", "#ffe8c0"), ray("shimmer", 60, 1700, 40, "#fff2dc", "#d8a868", { w: 80 }), { t: "ring", s: 420, b: 24, w: 18, m: 10, c: "#ffe0b0" }, iris(110, 200, 10, "#e0b080", { k: 0 })]],
        ["Detective", "Cinematic", [glow(700, 45, "#d8f0ff", "#4aa0c0"), glow(200, 100, "#ffffff", "#c0e8ff"), streak(1800, 1.6, 70, "#e8fbff", "#4ac0e0"), ray("glint", 4, 520, 60, "#ffffff", "#90d8f0", { r: 45 }), iris(140, 130, 20, "#50b0c8"), iris(190, 220, 14, "#3a90b0")]],
        ["Car Headlight", "Cinematic", [glow(1100, 45, "#eaf3ff", "#6a90d8"), glow(340, 100, "#ffffff", "#dfeaff"), ray("glint", 6, 760, 55, "#ffffff", "#a8c4ff", { w: 3, v: 25 }), streak(1600, 2.5, 50, "#f0f6ff", "#7aa0ff"), { t: "ring", s: 360, b: 26, w: 10, m: 30 }, { t: "caustic", d: 150, s: 260, b: 24, c: "#c8dcff", c2: "#5a80d8" }, multi(5, 80, 16, "#a8c8ff", "#ffd8a0", 31)]],
        ["Vintage Lens", "Cinematic", [glow(1500, 42, "#ffd8b0", "#b85a8a"), glow(360, 90, "#fff6e8", "#ffc890"), { t: "hoop", d: 40, s: 900, b: 30, g: 200, m: 100, w: 12 }, multi(12, 150, 22, "#c87ab0", "#e8b45a", 42, { v: 85 }), { t: "caustic", d: 175, s: 420, b: 30 }, { t: "orbs", s: 900, b: 22, c: "#ffd0b0", c2: "#c07a9a" }]],
        // ---------------------------------------------------------------- Sci-Fi
        ["Hyperdrive", "Sci-Fi", [glow(1000, 45, "#7fe0ff", "#1a4cff"), glow(260, 100, "#ffffff", "#a0f0ff"), streak(3000, 1, 90, "#d8ffff", "#1a8cff"), ray("spikes", 130, 900, 55, "#c8f8ff", "#2a7cff", { a: 60, v: 85 }), { t: "ring", s: 700, b: 30, w: 6, m: 0, c: "#5ad0ff" }, { t: "ring", s: 1000, b: 16, w: 4, m: 0, c: "#3a80ff" }]],
        ["Plasma Core", "Sci-Fi", [glow(1200, 50, "#ff6ae0", "#5a1aff"), glow(300, 100, "#ffffff", "#ffa0f0"), ray("shimmer", 160, 700, 60, "#ffc0f8", "#a03aff", { a: 100 }), ray("sparkle", 90, 760, 60, "#ffd8fb", "#c05aff"), { t: "ring", s: 480, b: 36, w: 10, m: 0, c: "#e07aff" }]],
        ["Alien Green", "Sci-Fi", [glow(1200, 45, "#8affb0", "#0a8a4a"), glow(280, 95, "#f4fff4", "#a0ffb8"), streak(2200, 1.5, 65, "#d8ffe0", "#1ac060"), ray("glint", 3, 700, 55, "#e8ffee", "#4ae080", { r: 30, w: 4 }), multi(8, 110, 22, "#4ae08a", "#a0f05a", 9, { k: 8 }), { t: "hoop", d: 170, s: 800, b: 26, g: 90, m: 0, c: "#6affa0" }]],
        ["Engine Thrust", "Sci-Fi", [glow(1100, 50, "#5ab8ff", "#1a2cff", { a: 20 }), glow(520, 90, "#ffffff", "#7ad0ff"), glow(900, 60, "#c0ecff", "#2a70ff", { w: 25 }), streak(2400, 2, 70, "#e0f6ff", "#2a80ff"), ray("spikes", 60, 520, 50, "#d0f0ff", "#4a90ff", { a: 90 })]],
        ["Red Alert", "Sci-Fi", [glow(1300, 50, "#ff5a4a", "#a00010"), glow(260, 95, "#fff0ea", "#ff8a7a"), streak(2600, 1.4, 80, "#ffd8d0", "#ff1a20"), { t: "ring", s: 560, b: 30, w: 8, m: 0, c: "#ff4a40" }, iris(130, 150, 24, "#ff3a3a"), iris(170, 260, 16, "#d02030")]],
        ["Portal", "Sci-Fi", [glow(800, 40, "#7ae8ff", "#7a2aff"), { t: "ring", s: 620, b: 70, w: 14, m: 0, c: "#7ad8ff" }, { t: "ring", s: 760, b: 34, w: 6, m: 0, c: "#b06aff" }, ray("sparkle", 120, 900, 70, "#e0fbff", "#9a5aff", { a: 80 }), ray("shimmer", 140, 900, 40, "#c0f0ff", "#8a4aff", { a: 100 }), streak(1800, 1.2, 40, "#c8f4ff", "#8a4aff")]],
        // ---------------------------------------------------------------- Motion Design
        ["Clean Star", "Motion Design", [glow(600, 45, "#ffffff", "#8ab4ff"), glow(140, 100, "#ffffff"), ray("glint", 4, 900, 90, "#ffffff", "#a8c8ff", { w: 3 })]],
        ["Six Point", "Motion Design", [glow(560, 45, "#fff4e0", "#ffb050"), glow(150, 100, "#ffffff"), ray("glint", 6, 760, 90, "#ffffff", "#ffcf8a", { w: 4, r: 30 })]],
        ["Logo Sweep", "Motion Design", [glow(420, 60, "#ffffff", "#9ac4ff"), streak(1500, 1.4, 100, "#ffffff", "#6aa8ff"), ray("glint", 2, 380, 80, "#ffffff", "#c0dcff", { r: 90, w: 4 })]],
        ["Neon Pink", "Motion Design", [glow(1000, 50, "#ff7ad0", "#ff1a80"), glow(200, 100, "#ffffff", "#ffc0e8"), streak(2000, 1.6, 75, "#ffe0f4", "#ff2a9a"), { t: "ring", s: 440, b: 34, w: 8, m: 0, c: "#ff6ac0" }, multi(6, 90, 20, "#ff5ab0", "#7a8aff", 5, { k: 6 })]],
        ["Rainbow Hoop", "Motion Design", [glow(700, 40, "#ffffff", "#a0b8ff"), glow(200, 95, "#ffffff"), { t: "ring", s: 780, b: 55, w: 14, m: 100 }, { t: "hoop", d: 150, s: 900, b: 45, g: 150, m: 100, w: 10 }]],
        ["Sparkler", "Motion Design", [glow(700, 50, "#ffd890", "#ff7a1a"), glow(160, 100, "#ffffff", "#ffe8b0"), ray("sparkle", 150, 760, 90, "#fff6dc", "#ffb040", { a: 90, v: 90 }), ray("spikes", 70, 520, 60, "#fff0c8", "#ffa030", { a: 100, v: 90 })]],
        ["Bokeh Dust", "Motion Design", [glow(1300, 35, "#ffd8a8", "#c06a3a"), glow(220, 80, "#fff6e8", "#ffd090"), { t: "orbs", s: 1500, b: 45, k: 90, w: 90, v: 80, c: "#ffe0b8", c2: "#ff9a50" }]],
        // ---------------------------------------------------------------- Subtle
        ["Soft Kiss", "Subtle", [glow(1400, 30, "#fff0e0", "#ffb890"), glow(260, 60, "#ffffff", "#ffe8d0")]],
        ["Clean Glow", "Subtle", [glow(900, 40, "#ffffff", "#a8c4ff"), glow(180, 90, "#ffffff")]],
        ["Thin Streak", "Subtle", [glow(300, 60, "#ffffff", "#9cc0ff"), streak(2200, 0.6, 70, "#ffffff", "#6a9cff")]],
        ["Only Irises", "Subtle", [multi(10, 120, 24, "#ffb878", "#78b8ff", 17, { v: 80 }), iris(180, 300, 14, "#a8a0ff")]],
        ["Edge Leak", "Subtle", [glow(2600, 25, "#ff9a5a", "#e03a5a", { tr: 1, tg: 45, tb: 320, ts: 140 }), glow(1200, 18, "#ffd8a0", "#ff7a3a", { tr: 1, tg: 45, tb: 380, ts: 130 })]],
        ["Dirty Lens", "Subtle", [glow(1000, 30, "#fff4e4", "#c8a888"), glow(200, 80, "#ffffff", "#ffe8cc"), { t: "orbs", s: 1300, b: 30, k: 80, w: 45, v: 90, c: "#fff0dc", c2: "#d8b490" }, { t: "caustic", d: 165, s: 240, b: 18, c: "#e8d0b0", c2: "#b88a60" }]],
        // ---------------------------------------------------------------- Artificial lights
        ["Stage Spot", "Lights", [glow(1300, 45, "#fff4dc", "#ffb85a"), glow(400, 100, "#ffffff", "#fff0c8"), ray("glint", 12, 640, 50, "#ffffff", "#ffd890", { v: 40 }), { t: "ring", s: 520, b: 24, w: 9, m: 50 }, multi(6, 100, 18, "#ffd090", "#a0c8ff", 23)]],
        ["Street Lamp", "Lights", [glow(1000, 48, "#ffc070", "#d8601a"), glow(240, 90, "#fff0d0", "#ffc070"), ray("glint", 8, 560, 60, "#ffe8c0", "#ff9a3a", { r: 22 }), iris(140, 120, 16, "#ff9a5a", { k: 8 })]],
        ["LED Panel", "Lights", [glow(900, 40, "#e8f4ff", "#5a9cff"), glow(300, 100, "#ffffff", "#e0f0ff"), streak(1100, 2, 55, "#ffffff", "#8abcff", { k: 3, v: 0 }), iris(130, 100, 20, "#8ac0ff", { k: 4 }), iris(165, 160, 14, "#6aa0ff", { k: 4 })]],
        ["Police Blue", "Lights", [glow(1300, 55, "#4a7cff", "#0a1aff"), glow(260, 95, "#f0f6ff", "#80a8ff"), streak(2400, 2, 70, "#c8d8ff", "#1a3cff"), ray("glint", 6, 520, 50, "#e0eaff", "#4a70ff"), iris(150, 200, 20, "#3a5cff", { k: 0 })]],
        ["Welding Arc", "Lights", [glow(1200, 50, "#c8e4ff", "#3a6cff"), glow(300, 100, "#ffffff", "#e0f4ff"), ray("spikes", 160, 800, 60, "#ffffff", "#8ac0ff", { a: 100, v: 95 }), ray("sparkle", 110, 900, 80, "#ffe8c0", "#ff9a3a", { a: 100, v: 95 }), ray("glint", 5, 900, 60, "#ffffff", "#a8d0ff", { v: 60 })]],
        ["Camera Flash", "Lights", [glow(2200, 60, "#ffffff", "#c8dcff"), glow(700, 100, "#ffffff"), ray("glint", 8, 1400, 80, "#ffffff", "#d8e8ff", { w: 4, v: 30 }), streak(2600, 2.5, 60, "#ffffff", "#a8c8ff"), { t: "ring", s: 900, b: 26, w: 8, m: 60 }]]
    ];
    PRE = PRE.map(function (p) { return { id: p[1] + "/" + p[0], name: p[0], sub: p[1], els: p[2].map(function (e) { return el(e.t, e); }) }; });
