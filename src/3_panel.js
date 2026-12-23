    // =====================================================================================
    //  3. PANEL
    // =====================================================================================

    function load(key, def) { try { if (app.settings.haveSetting(APP, key)) return JSON.parse(app.settings.getSetting(APP, key)); } catch (e) {} return def; }
    function save(key, v) { try { app.settings.saveSetting(APP, key, JSON.stringify(v)); } catch (e) {} }

    var mine = load("mine", []), fav = load("fav", []);        // mine: [{name, o}] - flares saved by the user
    var S = { tab: "pre", sub: "All", sel: null, top: 0, hover: -1, page: "look", el: 0, which: "c", etop: 0 };
    var cur = { l: null, o: null, key: "" };                   // the flare being edited
    var C = { card: [0.155, 0.165, 0.2, 1], cardH: [0.2, 0.215, 0.265, 1], line: [0.26, 0.28, 0.34, 1], acc: [0.95, 0.55, 0.18, 1], txt: [0.9, 0.91, 0.94, 1], dim: [0.56, 0.58, 0.65, 1] };
    var ui = thisObj instanceof Panel ? thisObj : new Window("palette", APP, undefined, { resizeable: true });
    ui.orientation = "column"; ui.alignChildren = ["fill", "top"]; ui.spacing = 6; ui.margins = 8;

    // --- drawing ---
    var FONTS = {};
    function F(size, bold) { var k = size + (bold ? 1000 : 0); return FONTS[k] || (FONTS[k] = ScriptUI.newFont("dialog", bold ? "BOLD" : "REGULAR", size)); }
    function fillR(g, x, y, w, h, c) { g.newPath(); g.rectPath(x, y, w, h); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, c)); }
    function strokeR(g, x, y, w, h, c, t) { g.newPath(); g.rectPath(x, y, w, h); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, c, t || 1)); }
    function dot(g, x, y, r, c) { g.newPath(); g.ellipsePath(x - r, y - r, r * 2, r * 2); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, c)); }
    function str(g, s, x, y, c, size, bold) { g.drawString(s, g.newPen(g.PenType.SOLID_COLOR, c, 1), x, y, F(size, bold)); }
    function cut(s, w, size) { var n = Math.floor(w / (size * 0.54)); return s.length > n ? s.substr(0, Math.max(1, n - 1)) + "\u2026" : s; }
    function segments(parent, h, size, items, isOn, pick, name) {
        var g = parent.add("group", undefined, undefined, { name: name }), boxes = [], need0; g.preferredSize = [240, h]; g.alignment = ["fill", "top"];
        g.onDraw = function () {
            var gr = this.graphics, W = this.size.width, x = 0, y = 0, L = items(), rows = 1; boxes = [];
            for (var i = 0; i < L.length; i++) {
                var w = Math.ceil(L[i][1].length * size * 0.56) + 14; if (x + w > W && x > 0) { x = 0; y += h + 3; rows++; }
                var on = isOn(L[i][0]); fillR(gr, x, y, w, h, on ? C.acc : C.card); str(gr, L[i][1], x + 7, y + (h - size * 1.25) / 2, on ? [0.08, 0.06, 0.03, 1] : C.txt, size);
                boxes.push([x, y, w, h, L[i][0]]); x += w + 3;
            }
            var need = rows * (h + 3) - 3; if (need !== need0) { need0 = need; g.preferredSize = [240, need]; relayout = true; }
        };
        g.addEventListener("mousedown", function (e) { for (var i = 0; i < boxes.length; i++) { var b = boxes[i]; if (e.clientX >= b[0] && e.clientX < b[0] + b[2] && e.clientY >= b[1] && e.clientY < b[1] + b[3]) { pick(b[4]); poke(); return; } } });
        return g;
    }
    var relayout = false;

    // --- header ---
    var head = ui.add("group", undefined, undefined, { name: "head" }); head.preferredSize = [240, 26]; head.alignment = ["fill", "top"];
    head.onDraw = function () {
        var g = this.graphics; dot(g, 13, 13, 11, [0.95, 0.55, 0.18, 0.18]); dot(g, 13, 13, 7, [0.95, 0.55, 0.18, 0.4]); dot(g, 13, 13, 3.2, [1, 0.95, 0.85, 1]); fillR(g, 0, 12.4, 26, 1.2, [1, 0.8, 0.5, 0.9]);
        str(g, APP, 33, 4, C.txt, 14, true); str(g, cut(cur.l ? cur.o.name : "no flare selected", this.size.width - 125, 11), 118, 7, cur.l ? C.acc : C.dim, 11);
    };
    segments(ui, 24, 12, function () { return [["pre", "Presets"], ["els", "Elements"], ["glob", "Flare"]]; }, function (id) { return S.tab === id; }, function (id) { S.tab = id; show(); }, "tabs");

    function pane(name) { var p = ui.add("group", undefined, undefined, { name: name }); p.orientation = "column"; p.spacing = 6; p.alignChildren = ["fill", "top"]; p.alignment = ["fill", "top"]; return p; }
    var pPre = pane("presets"), pEls = pane("elements"), pGlob = pane("flare");
    var status = ui.add("statictext", undefined, "Double-click a preset to add a flare.", { name: "status" }); status.alignment = ["fill", "top"]; status.preferredSize = [240, 18];
    function say(s) { status.text = s; status.helpTip = s; }

    // ============================ working with the comp ============================
    function comp() { var c = app.project.activeItem; return c instanceof CompItem ? c : null; }
    function run(name, f) { app.beginUndoGroup(APP + ": " + name); try { return f(); } catch (e) { say("Error: " + e.message); } finally { app.endUndoGroup(); } }
    function findFlare() {          // the selected flare, or the only one in the comp
        var c = comp(), i, s, one = null, n = 0; if (!c) return null; s = c.selectedLayers;
        for (i = 0; i < s.length; i++) if (isFlare(s[i])) return s[i];
        for (i = 1; i <= c.numLayers; i++) if (isFlare(c.layer(i))) { one = c.layer(i); n++; }
        return n === 1 ? one : null;
    }
    function refresh(force) {
        var l = findFlare(), c = comp(), k = l ? c.id + "/" + l.id + "/" + l.comment.length + "/" + l.comment : "";
        if (k === cur.key && !force) return;
        var other = !cur.l || !l || cur.l.id !== l.id; cur = { l: l, o: l ? read(l) : null, key: k };
        if (other) { S.el = 0; S.etop = 0; }
        fields();
    }
    function ctlP(name) { var e = cur.l && cur.l.property("ADBE Effect Parade").property(name); return e ? e.property(1) : null; }
    // Changes are collected and applied a moment later, so dragging a slider stays smooth
    var due = null, waiting = false;
    function live(f) { if (!cur.l) return; due = f || due || function () {}; if (!waiting) { waiting = true; app.scheduleTask("$.global.__flareLive()", 1, false); } }
    function rebuild() { run("edit flare", function () { redraw(cur.l, cur.o); }); cur.key = comp().id + "/" + cur.l.id + "/" + cur.l.comment.length + "/" + cur.l.comment; }
    function change() { live(rebuild); }

    function addPreset(o) {
        var c = comp(); if (!c) { say("Open a composition first."); return; }
        run("add flare", function () {
            var src = c.selectedLayers.filter(function (l) { return !isFlare(l) && (l.nullLayer || l instanceof LightLayer); }), made = [];
            if (!src.length) src = [null];
            src.forEach(function (s) { made.push(createFlare(c, copy(o), s)); });
            for (var i = 1; i <= c.numLayers; i++) c.layer(i).selected = made.some(function (m) { return m.id === c.layer(i).id; });
            say(src[0] ? made.length + " flare" + (made.length > 1 ? "s" : "") + " following " + src.map(function (s) { return s.name; }).join(", ") + "." : "Flare added. Move the layer to move the light.");
        });
        refresh(true);
    }
    function swapPreset(o) {        // another look on the selected flare: position, keys and effect controls stay
        if (!cur.l) { say("Select a flare first."); return; }
        var old = cur.o; cur.o = copy(o); if (cur.l.name.indexOf("Flare - " + old.name) >= 0) cur.l.name = cur.l.name.replace("Flare - " + old.name, "Flare - " + cur.o.name);
        rebuild(); S.el = 0; S.etop = 0; fields(); say("Changed to " + cur.o.name + ".");
    }

    // ============================ PRESETS ============================
    var IMG = {};
    function picture(id) { return IMG[id] || (IMG[id] = THUMBS[id] ? ScriptUI.newImage(THUMBS[id]) : null); }
    function list() {
        var L = [];
        if (S.sub === "All" || S.sub === "\u2605 Mine") mine.forEach(function (m, i) { if (S.sub !== "All") L.push({ name: m.name, o: m.o, mine: i }); });
        PRE.forEach(function (p) { if (S.sub === "All" || p.sub === S.sub || S.sub === "\u2605 Mine" && fav.indexOf(p.id) >= 0) L.push({ name: p.name, id: p.id, pr: p }); });
        return L;
    }
    function flareFrom(it) { return it.pr ? flareOf(it.pr) : copy(it.o); }
    segments(pPre, 19, 11, function () { var a = [["All", "All"]], s = {}; PRE.forEach(function (p) { if (!s[p.sub]) { s[p.sub] = 1; a.push([p.sub, p.sub]); } }); a.push(["\u2605 Mine", "\u2605 Mine"]); return a; }, function (id) { return S.sub === id; }, function (id) { S.sub = id; S.top = 0; }, "chips");
    var GAP = 6, grid = pPre.add("group", undefined, undefined, { name: "grid" }), geo = null; grid.preferredSize = [240, 320]; grid.alignment = ["fill", "top"];
    grid.onDraw = function () {
        var g = this.graphics, W = this.size.width - 10, H = this.size.height, L = list(), cols = Math.max(2, Math.floor((W + GAP) / 126)), cw = (W - (cols - 1) * GAP) / cols, ch = cw * 0.5625 + 18, rows = Math.max(1, Math.floor((H + GAP) / (ch + GAP))), total = Math.ceil(L.length / cols);
        S.top = Math.max(0, Math.min(S.top, total - rows)); geo = { W: W, H: H, L: L, cols: cols, cw: cw, ch: ch, rows: rows, total: total };
        for (var i = 0; i < rows * cols; i++) {
            var n = S.top * cols + i, it = L[n]; if (!it) break;
            var x = (i % cols) * (cw + GAP), y = Math.floor(i / cols) * (ch + GAP), on = S.sel && S.sel.name === it.name && S.sel.mine === it.mine, im = it.id && picture(it.id);
            fillR(g, x, y, cw, ch, S.hover === n ? C.cardH : C.card); fillR(g, x, y, cw, ch - 18, [0, 0, 0, 1]);
            if (im) g.drawImage(im, x, y, cw, ch - 18); else sketch(g, it.o, x, y, cw, ch - 18);
            str(g, cut(it.name, cw - 22, 11), x + 5, y + ch - 16, C.txt, 11);
            var isF = it.id && fav.indexOf(it.id) >= 0; if (S.hover === n || isF) str(g, it.mine !== undefined ? "\u00D7" : "\u2605", x + cw - 15, y + ch - 17, isF ? [1, 0.79, 0.24, 1] : C.dim, 12);
            strokeR(g, x + 0.5, y + 0.5, cw - 1, ch - 1, on ? C.acc : C.line, on ? 2 : 1);
        }
        if (!L.length) str(g, "Save a flare on the Flare tab, or click \u2605 on a preset.", 6, 10, C.dim, 11);
        if (total > rows) { var bh = Math.max(24, H * rows / total); fillR(g, W + 4, 0, 6, H, C.card); fillR(g, W + 4, (H - bh) * S.top / (total - rows), 6, bh, C.dim); }
    };
    function sketch(g, o, x, y, w, h) {      // a saved flare has no picture: its elements as plain shapes
        var u = h / 1080, lx = 0.33, ly = 0.37;
        o.els.forEach(function (e) {
            var p = [cl(lx + (0.5 - lx) * e.d / 100, 0.05, 0.95) * w + x, cl(ly + (0.5 - ly) * e.d / 100, 0.05, 0.95) * h + y], r = Math.min(e.s * u / 2, p[0] - x, x + w - p[0], p[1] - y, y + h - p[1]), c = hex(e.c2);
            if (e.h) return; if (e.t === "streak") fillR(g, Math.max(x, p[0] - e.s * u / 2), p[1] - 0.7, Math.min(x + w, p[0] + e.s * u / 2) - Math.max(x, p[0] - e.s * u / 2), 1.4, c.concat(0.8));
            else if (e.t === "glow") for (var i = 1; i <= 6; i++) dot(g, p[0], p[1], r * i / 6, c.concat(e.b / 700)); else dot(g, p[0], p[1], r * 0.6, c.concat(e.b / 300));
        });
    }
    function hit(e) { if (!geo || e.clientX > geo.W) return -1; var a = Math.floor(e.clientX / (geo.cw + GAP)), b = Math.floor(e.clientY / (geo.ch + GAP)), n = (S.top + b) * geo.cols + a; return a < geo.cols && b < geo.rows && n < geo.L.length ? n : -1; }
    var drag = false, last = { n: -1, t: 0 };
    function scrollTo(y) { if (geo.total > geo.rows) S.top = Math.round(cl(y / geo.H, 0, 1) * (geo.total - geo.rows)); poke(); }
    grid.addEventListener("mousedown", function (e) {
        if (geo && e.clientX > geo.W) { drag = true; scrollTo(e.clientY); return; }
        var n = hit(e), now = new Date().getTime(), it = geo && geo.L[n]; if (n < 0) return;
        var x = (n % geo.cols) * (geo.cw + GAP), y = (Math.floor(n / geo.cols) - S.top) * (geo.ch + GAP);
        if (e.clientX > x + geo.cw - 20 && e.clientY > y + geo.ch - 19) {
            if (it.mine !== undefined) { mine.splice(it.mine, 1); save("mine", mine); S.sel = null; } else { var f = fav.indexOf(it.id); if (f >= 0) fav.splice(f, 1); else fav.push(it.id); save("fav", fav); }
            poke(); return;
        }
        S.sel = it; if (last.n === n && now - last.t < 600) { last.t = 0; addPreset(flareFrom(it)); } else last = { n: n, t: now }; poke();
    });
    grid.addEventListener("mousemove", function (e) { if (drag && e.buttons) { scrollTo(e.clientY); return; } drag = false; var n = hit(e); if (n !== S.hover) { S.hover = n; poke(); } });
    grid.addEventListener("mouseout", function () { S.hover = -1; poke(); });
    function rowOf(p) { var r = p.add("group"); r.spacing = 5; r.alignChildren = ["left", "center"]; r.alignment = ["fill", "top"]; return r; }
    function btn(p, t, n, w, tip, f) { var b = p.add("button", undefined, t, { name: n }); b.preferredSize = [w, 24]; b.helpTip = tip || ""; b.onClick = function () { f(); poke(); }; return b; }
    var r1 = rowOf(pPre);
    btn(r1, "\u25B2", "pgup", 28, "Scroll up", function () { S.top -= geo ? geo.rows : 1; }); btn(r1, "\u25BC", "pgdn", 28, "Scroll down", function () { S.top += geo ? geo.rows : 1; });
    btn(r1, "Add flare", "add", 80, "New flare layer. With nulls or lights selected, one flare follows each of them", function () { if (S.sel) addPreset(flareFrom(S.sel)); else say("Pick a preset first."); });
    btn(r1, "Change selected", "swap", 112, "Put this look on the selected flare. Its position, keys and effect controls stay", function () { if (S.sel) swapPreset(flareFrom(S.sel)); else say("Pick a preset first."); });

    // ============================ ELEMENTS ============================
    var stack = pEls.add("group", undefined, undefined, { name: "stack" }), RH = 20, ROWS = 7; stack.preferredSize = [240, RH * ROWS]; stack.alignment = ["fill", "top"];
    stack.onDraw = function () {
        var g = this.graphics, W = this.size.width, E = cur.o ? cur.o.els : []; fillR(g, 0, 0, W, RH * ROWS, C.card); S.etop = cl(S.etop, 0, Math.max(0, E.length - ROWS));
        if (!cur.o) { str(g, "Select a flare layer to edit its elements.", 8, 10, C.dim, 11); return; }
        for (var i = 0; i < ROWS; i++) {
            var n = i + S.etop, e = E[n], y = i * RH; if (!e) break;
            if (n === S.el) fillR(g, 0, y, W, RH - 1, [0.95, 0.55, 0.18, 0.28]);
            dot(g, 12, y + 10, 4, e.h ? C.line : [1, 1, 1, 0.9]); str(g, "S", 25, y + 3, e.solo ? C.acc : C.line, 11, true); dot(g, 47, y + 10, 5, hex(e.c2).concat(1)); dot(g, 47, y + 10, 2.5, hex(e.c).concat(1));
            str(g, cut(e.n, W - 150, 11), 60, y + 3, e.h ? C.dim : C.txt, 11); if (e.n !== TYPE[e.t].label) str(g, TYPE[e.t].label, W - 88, y + 3, C.dim, 10); if (e.tr) str(g, "\u25C6", W - 18, y + 3, [1, 0.35, 0.3, 1], 10);
        }
        if (E.length > ROWS) fillR(g, W - 4, RH * ROWS * S.etop / E.length, 4, RH * ROWS * ROWS / E.length, C.dim);
    };
    stack.helpTip = "Dot: show or hide. S: solo. Red mark: the element has a trigger";
    stack.addEventListener("mousedown", function (e) {
        if (!cur.o) return; var n = Math.floor(e.clientY / RH) + S.etop, x = cur.o.els[n]; if (!x) return;
        if (e.clientX < 21) { x.h = x.h ? 0 : 1; change(); } else if (e.clientX < 38) { if (x.solo) delete x.solo; else x.solo = 1; change(); } else { S.el = n; fields(); }
        poke();
    });
    function E() { return cur.o && cur.o.els[S.el]; }
    var r2 = rowOf(pEls), quiet = false;
    var dAdd = r2.add("dropdownlist", undefined, ["+ Add element"].concat(TYPES.map(function (t) { return t[1]; })), { name: "addEl" }); dAdd.preferredSize = [118, 24]; dAdd.selection = 0;
    dAdd.onChange = function () {
        var i = dAdd.selection ? dAdd.selection.index : 0; if (quiet || !i) return; quiet = true; dAdd.selection = 0; quiet = false;
        if (!cur.o) { say("Select a flare first."); return; } cur.o.els.push(el(TYPES[i - 1][0], { sd: cur.o.els.length + 1 })); S.el = cur.o.els.length - 1; S.etop = 99; fields(); change();
    };
    function move(d) { var L = cur.o && cur.o.els, n = S.el + d; if (!L || !L[n] || !L[S.el]) return; var t = L[S.el]; L[S.el] = L[n]; L[n] = t; S.el = n; if (n < S.etop) S.etop = n; if (n >= S.etop + ROWS) S.etop = n - ROWS + 1; change(); }
    btn(r2, "\u25B2", "elUp", 26, "Move up", function () { move(-1); }); btn(r2, "\u25BC", "elDn", 26, "Move down", function () { move(1); });
    btn(r2, "Copy", "elDup", 46, "Duplicate the element", function () { if (!E()) return; var x = copy(E()); x.sd++; cur.o.els.splice(S.el + 1, 0, x); S.el++; fields(); change(); });
    btn(r2, "\u00D7", "elDel", 26, "Delete the element", function () { if (!E()) return; cur.o.els.splice(S.el, 1); S.el = Math.max(0, Math.min(S.el, cur.o.els.length - 1)); fields(); change(); });
    segments(pEls, 20, 11, function () { return [["look", "Look"], ["place", "Place"], ["trig", "Trigger"]]; }, function (id) { return S.page === id; }, function (id) { S.page = id; fields(); }, "pages");

    function slider(p, label, name, lo, hi, unit, f, dec) {
        var r = rowOf(p), a = r.add("statictext", undefined, label), v; a.preferredSize = [90, 18];
        var s = r.add("slider", undefined, lo, lo, hi, { name: name }); s.alignment = ["fill", "center"]; s.preferredSize = [116, 18]; var t = r.add("statictext", undefined, ""); t.preferredSize = [54, 18];
        function fmt(x) { return (dec ? x.toFixed(dec) : Math.round(x)) + unit; }
        var lastV = lo; s.onChanging = s.onChange = function () { v = dec ? Math.round(s.value * 100) / 100 : Math.round(s.value); t.text = fmt(v); if (v !== lastV) { lastV = v; f(v); } };
        return { row: r, lab: a, set: function (x) { x = Number(x); s.value = cl(x, lo, hi); lastV = x; t.text = fmt(x); } };
    }
    function elSet(k) { return function (v) { var e = E(); if (e) { e[k] = v; change(); } }; }
    var U = {}, LOOK = [["b", "Brightness", 0, 100, " %"], ["s", "Size", 10, 4000, " px"], ["w", "Thickness", 0.2, 100, " %", 1], ["k", "Count", 0, 200, ""], ["v", "Variation", 0, 100, " %"], ["e", "Softness", 0, 100, " %"], ["g", "Arc", 0, 360, "\u00B0"], ["m", "Rainbow", 0, 100, " %"], ["a", "Shimmer", 0, 100, " %"], ["sd", "Random seed", 1, 60, ""]];
    LOOK.forEach(function (x) { U[x[0]] = slider(pEls, x[1], "el_" + x[0], x[2], x[3], x[4], elSet(x[0]), x[5]); });
    U.d = slider(pEls, "Distance", "el_d", -100, 300, " %", elSet("d")); U.d.lab.helpTip = "Place on the line through the center: 0 = on the light, 100 = center of the frame, 200 = mirrored";
    U.r = slider(pEls, "Rotation", "el_r", -180, 180, "\u00B0", elSet("r")); U.x = slider(pEls, "Shift X", "el_x", -960, 960, " px", elSet("x")); U.y = slider(pEls, "Shift Y", "el_y", -540, 540, " px", elSet("y"));
    var cAr = pEls.add("checkbox", undefined, "Turn with the light (auto-rotate)", { name: "el_ar" }); cAr.alignment = ["left", "top"]; cAr.onClick = function () { if (E()) { E().ar = cAr.value ? 1 : 0; change(); } };
    var rT = rowOf(pEls); rT.add("statictext", undefined, "Trigger").preferredSize = [90, 18]; var dTr = rT.add("dropdownlist", undefined, ["Off", "Near the frame edge", "Near the center"], { name: "el_tr" }); dTr.preferredSize = [170, 24]; dTr.selection = 0;
    dTr.onChange = function () { if (quiet || !E() || !dTr.selection) return; E().tr = dTr.selection.index; fields(); change(); };
    U.tg = slider(pEls, "Range", "el_tg", 5, 100, " %", elSet("tg")); U.tb = slider(pEls, "Brightness", "el_tb", 0, 500, " %", elSet("tb")); U.ts = slider(pEls, "Scale", "el_ts", 0, 400, " %", elSet("ts"));
    // colors: two swatches and a field with every hue (white on top, dark at the bottom)
    var rC = rowOf(pEls), sw = rC.add("group", undefined, undefined, { name: "swatches" }); sw.preferredSize = [150, 24];
    var hx = rC.add("edittext", undefined, "", { name: "hex" }); hx.preferredSize = [72, 22]; hx.helpTip = "#rrggbb";
    sw.onDraw = function () { var g = this.graphics, e = E(); if (!e) return; [["c", "Inner"], ["c2", "Outer"]].forEach(function (p, i) { if (i && !has("c2")) return; fillR(g, i * 74, 2, 70, 20, hex(e[p[0]]).concat(1)); strokeR(g, i * 74 + 0.5, 2.5, 69, 19, S.which === p[0] ? C.acc : C.line, S.which === p[0] ? 2 : 1); str(g, p[1], i * 74 + 6, 5, rgb2hsv(hex(e[p[0]]))[2] > 0.55 ? [0, 0, 0, 0.8] : [1, 1, 1, 0.9], 10); }); };
    sw.addEventListener("mousedown", function (e) { S.which = e.clientX > 72 && has("c2") ? "c2" : "c"; hexShow(); poke(); });
    var FX = 32, FY = 9, cf = pEls.add("group", undefined, undefined, { name: "colorField" }); cf.preferredSize = [240, 72]; cf.alignment = ["fill", "top"];
    function fieldColor(x, y) { return y < 0.6 ? hsv2rgb(x, y / 0.6, 1) : hsv2rgb(x, 1, 1 - (y - 0.6) / 0.4 * 0.85); }
    cf.onDraw = function () { var g = this.graphics, w = this.size.width / FX, h = 72 / FY, i, j; for (j = 0; j < FY; j++) for (i = 0; i < FX; i++) fillR(g, i * w, j * h, w + 0.6, h + 0.6, fieldColor(i / FX, j / (FY - 1)).concat(1)); };
    function pickAt(e) { if (!E()) return; setColor(toHex(fieldColor(cl(e.clientX / cf.size.width, 0, 0.999), cl(e.clientY / 72, 0, 1)))); }
    cf.addEventListener("mousedown", pickAt); cf.addEventListener("mousemove", function (e) { if (e.buttons) pickAt(e); });
    function setColor(h, typed) { var e = E(); if (!e || e[S.which] === h) return; e[S.which] = h; if (!typed) hx.text = h; change(); poke(); }
    function hexShow() { var e = E(); hx.text = e ? e[S.which] : ""; }
    hx.onChanging = hx.onChange = function () { var v = normHex(hx.text); if (v) setColor(v, true); };
    function has(k) { var e = E(); return !!e && TYPE[e.t].ui.indexOf(k) >= 0; }

    // ============================ FLARE ============================
    function baked(k) { return function (v) { if (cur.o) { cur.o[k] = v; change(); } }; }
    function control(name) { return function (v) { live(function () { run(name, function () { var p = ctlP(name), t = comp().time - cur.l.startTime; if (!p) return; if (p.numKeys) p.setValueAtTime(t, v); else p.setValue(v); }); }); }; }
    var G = {}, CT = [["br", "Brightness", "Brightness", 0, 400, " %"], ["sh", "Shimmer speed", "Shimmer Speed", 0, 400, " %"], ["fa", "Flicker", "Flicker Amount", 0, 100, " %"], ["fs", "Flicker speed", "Flicker Speed", 0, 5, "", 1], ["ef", "Edge fade", "Edge Fade", 0, 100, " %"]];
    G.size = slider(pGlob, "Size", "g_size", 10, 300, " %", baked("size")); G.hue = slider(pGlob, "Hue shift", "g_hue", -180, 180, "\u00B0", baked("hue")); G.sat = slider(pGlob, "Saturation", "g_sat", 0, 200, " %", baked("sat"));
    CT.forEach(function (x) { G[x[0]] = slider(pGlob, x[1], "g_" + x[0], x[3], x[4], x[5], control(x[2]), x[6]); });
    G.ef.lab.helpTip = "How far past the frame edge the light goes before the flare is gone. 0 = it never fades";
    function linkRow(label, name, ctlName, tip) {
        var r = rowOf(pGlob), ids = []; r.add("statictext", undefined, label).preferredSize = [90, 18]; var d = r.add("dropdownlist", undefined, ["None"], { name: name }); d.preferredSize = [170, 24]; d.selection = 0; d.helpTip = tip; var sig = "";
        d.onChange = function () { if (quiet || !cur.l || !d.selection) return; var i = d.selection.index, l = i ? comp().layer(ids[i - 1]) : cur.l; run(label, function () { ctlP(ctlName).setValue(l.index); }); say(i ? label + ": " + l.name : label + ": none"); };
        return function () {
            var c = comp(), L = [], n = 0, p = ctlP(ctlName), v = p ? p.value : 0, i, l; if (!c || !cur.l) return; ids = [];
            for (i = 1; i <= c.numLayers; i++) { l = c.layer(i); if (isFlare(l) || l instanceof CameraLayer || ctlName === "Occlusion Layer" && (l instanceof LightLayer || l.nullLayer)) continue; ids.push(i); L.push(i + ". " + cut(l.name, 150, 11)); if (i === v) n = ids.length; }
            var s = L.join("|") + n; if (s === sig) return; sig = s; quiet = true; d.removeAll(); d.add("item", "None"); L.forEach(function (x) { d.add("item", x); }); d.selection = n; quiet = false;
        };
    }
    var linkA = linkRow("Follow", "follow", "Source Layer", "The light sits on this layer (null, light or any layer, also in 3D through the camera)"), linkB = linkRow("Hide behind", "hide", "Occlusion Layer", "The flare goes out when the light is behind this layer (by its alpha)");
    var r3 = rowOf(pGlob), nm = r3.add("edittext", undefined, "My flare", { name: "saveName" }); nm.preferredSize = [150, 22];
    btn(r3, "Save preset", "savePreset", 100, "Keeps this flare under \u2605 Mine", function () { if (!cur.o) { say("Select a flare first."); return; } var o = copy(cur.o); o.name = nm.text || "My flare"; mine.unshift({ name: o.name, o: o }); save("mine", mine); say("Saved: " + o.name + " (Presets \u2192 \u2605 Mine)."); });

    // ============================ showing the right controls ============================
    function vis(c, on) { if (c.visible !== on) { c.visible = on; relayout = true; } }
    function show() { vis(pPre, S.tab === "pre"); vis(pEls, S.tab === "els"); vis(pGlob, S.tab === "glob"); fields(); }
    function fields() {
        var e = E(), p = S.page, t = e && TYPE[e.t], k;
        LOOK.forEach(function (x) { vis(U[x[0]].row, p === "look" && has(x[0])); });
        ["d", "x", "y"].forEach(function (x) { vis(U[x].row, p === "place" && !!e && e.t !== "orbs"); }); vis(U.r.row, p === "place" && has("r")); vis(cAr, p === "place" && has("ar"));
        vis(rT, p === "trig" && !!e); ["tg", "tb", "ts"].forEach(function (x) { vis(U[x].row, p === "trig" && !!e && !!e.tr && !(x === "ts" && e.t === "orbs")); }); vis(rC, p === "look" && !!e); vis(cf, p === "look" && !!e);
        if (e) {
            for (k in U) U[k].set(e[k]); U.k.lab.text = t.k; U.g.lab.text = e.t === "multi" ? "Sides" : "Arc"; U.w.lab.text = { spikes: "Thickness", iris: "Middle", multi: "Middle", orbs: "Dot size", glow: "Height" }[e.t] || "Thickness";
            quiet = true; dTr.selection = e.tr; quiet = false; cAr.value = !!e.ar; if (!has(S.which)) S.which = "c"; hexShow();
        }
        if (cur.o) { G.size.set(cur.o.size === undefined ? 100 : cur.o.size); G.hue.set(cur.o.hue || 0); G.sat.set(cur.o.sat === undefined ? 100 : cur.o.sat); CT.forEach(function (x) { var q = ctlP(x[2]); if (q) G[x[0]].set(q.value); }); }
        if (S.tab === "els" && p === "place" && e && e.t === "orbs") say("Lens Orbs sit on the lens, so they have no place of their own.");
        if (S.tab === "glob") { linkA(); linkB(); }
        if (relayout) { relayout = false; ui.layout.layout(true); fit(); }
    }
    // the preset grid takes the free height
    function fit() { if (S.tab !== "pre") return; var b = status.bounds, free = ui.size.height - 8 - (b[1] + b.height), h = Math.max(160, grid.size.height + free); if (Math.abs(h - grid.preferredSize[1]) > 2) { grid.preferredSize = [240, h]; ui.layout.layout(true); } }

    var G0 = $.global; function stop(id) { try { app.cancelTask(id); } catch (e) {} }
    function poke() { app.scheduleTask("$.global.__flareDraw()", 1, false); }
    G0.__flareDraw = function () {};
    G0.__flareLive = function () { waiting = false; var f = due; due = null; try { if (f && cur.l) f(); } catch (e) { say("Error: " + e.message); } };
    G0.__flareTick = function () { try { if (!waiting) refresh(); if (S.tab === "glob") { linkA(); linkB(); } if (relayout) { relayout = false; ui.layout.layout(true); } fit(); } catch (e) {} };
    if (G0.__flareTask) stop(G0.__flareTask); G0.__flareTask = app.scheduleTask("$.global.__flareTick()", 300, true);
    ui.onClose = function () { stop(G0.__flareTask); };
    ui.onResizing = ui.onResize = function () { this.layout.resize(); };
    refresh(true); show();
    if (ui instanceof Window) { ui.center(); ui.show(); } else ui.layout.layout(true);
