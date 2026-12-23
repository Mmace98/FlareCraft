    // =====================================================================================
    //  2. ENGINE - a flare is ONE shape layer. Its position is the light. Every element is a group
    //  with a gradient, added to the ones under it. What has to follow the light does it with an expression.
    // =====================================================================================

    var TAG = "\u27E6" + APP + "\u27E7", ADD = 9;       // ADD: number of the Add mode of shape groups in EffectCraft

    function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
    function toHex(c) { return "#" + c.map(function (v) { var s = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16); return s.length < 2 ? "0" + s : s; }).join(""); }
    function normHex(s) { var m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(s).replace(/\s/g, "")); if (!m) return null; s = m[1]; if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; return "#" + s.toLowerCase(); }
    function hsv2rgb(h, s, v) { h = h - Math.floor(h); var i = Math.floor(h * 6) % 6, f = h * 6 - Math.floor(h * 6), p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i]; }
    function rgb2hsv(c) { var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn, h = 0; if (dd) { h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h /= 6; if (h < 0) h += 1; } return [h, mx ? dd / mx : 0, mx]; }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function rnd(seed) { var s = (seed * 7919 + 17) % 2147483647; return function () { s = (s * 48271) % 2147483647; return s / 2147483647; }; }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function copy(o) { return JSON.parse(JSON.stringify(o)); }
    function fx(n) { return String(Math.round(n * 1000) / 1000); }

    // ---------------------------------------------------------------- the flare's data, kept in the layer comment
    function tagOf(l) { var s = l && l.comment || "", i = s.indexOf(TAG); return i < 0 ? null : s.substr(i + TAG.length); }
    function read(l) { var s = tagOf(l), o; if (!s) return null; try { o = JSON.parse(s); } catch (e) { return null; } o.els = o.els.map(function (e) { return el(e.t, e); }); return o; }
    function write(l, o) {
        var s = l.comment || "", i = s.indexOf(TAG), d = copy(o);
        d.els = d.els.map(function (e) { var x = { t: e.t, n: e.n }, b = el(e.t, {}); for (var k in e) if (e[k] !== b[k]) x[k] = e[k]; return x; });      // only what differs from the defaults
        l.comment = (i < 0 ? s : s.substr(0, i)) + TAG + JSON.stringify(d);
    }
    function isFlare(l) { return !!tagOf(l); }

    // ---------------------------------------------------------------- drawing
    var B = null;       // what is being built: { l: layer, u: pixels per 1080p pixel, W, H, o: flare }
    function raw(p, v) { app.run("prop.set", { layer: B.l.id, prop: p.__uid, value: v }); }
    function group(parent, name, plain) { var g = parent.addProperty("ADBE Vector Group"); g.name = name; if (!plain) raw(g.property("ADBE Vector Blend Mode"), ADD); return g; }
    function box(g) { return g.property("ADBE Vectors Group"); }
    function tr(g, n) { return g.property("ADBE Vector Transform Group").property("ADBE Vector " + n); }
    function ellipse(v, w, h, x, y) { var e = v.addProperty("ADBE Vector Shape - Ellipse"); e.property("ADBE Vector Ellipse Size").setValue([w, h]); if (x || y) e.property("ADBE Vector Ellipse Position").setValue([x, y]); }
    function path(v, pts, tin, tout) { var s = new Shape(); s.vertices = pts; if (tin) { s.inTangents = tin; s.outTangents = tout; } s.closed = true; v.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(s); }
    // radial gradient: colors [[place, rgb]], opacities [[place, 0-1]], both 0-1 from the middle to radius r
    function fill(v, r, cols, ops, cx) {
        var f = v.addProperty("ADBE Vector Graphic - G-Fill");
        f.property("type").setValue(2); f.property("start").setValue([cx || 0, 0]); f.property("end").setValue([(cx || 0) + r, 0]);
        raw(f.property("colors"), { colors: cols.map(function (c) { return [c[0], c[1].concat(1)]; }), opacities: ops.map(function (o) { return [o[0], cl(o[1], 0, 1)]; }) });
        return f;
    }
    // color of an element after the flare's own hue shift and saturation
    function col(h) { var o = B.o, c = hex(h), x; if (!o.hue && (o.sat === undefined || o.sat === 100)) return c; x = rgb2hsv(c); return hsv2rgb(x[0] + (o.hue || 0) / 360, cl(x[1] * (o.sat === undefined ? 100 : o.sat) / 100, 0, 1), x[2]); }
    var SPEC = [[0.45, 0.25, 1], [0.2, 0.5, 1], [0.25, 0.9, 0.9], [0.55, 0.95, 0.45], [1, 0.9, 0.3], [1, 0.55, 0.2], [1, 0.2, 0.25]]; function spectrum(t) { t = cl(t, 0, 1) * 6; var i = Math.min(5, Math.floor(t)); return mix(SPEC[i], SPEC[i + 1], t - i); }           // violet inside, red outside
    var TWO = function (e) { return [[0, col(e.c)], [1, col(e.c2)]]; };

    // ---------------------------------------------------------------- expressions
    // fromComp() takes the layer's scale, rotation and parents into account, so the axis is always right
    var AXIS = "var c=effect('Center')(1).value,v=fromComp([c[0],c[1],0]);";
    function posExpr(d, x, y) { return AXIS + "[v[0]*" + fx(d / 100) + (x ? "+" + fx(x) : "") + ",v[1]*" + fx(d / 100) + (y ? "+" + fx(y) : "") + "]"; }
    function trigger(e) {       // t: 0 far from the edge (or center), 1 at it
        var r = fx(Math.max(1, e.tg) / 100 * B.H);
        return "var P=toComp([0,0,0]),q=" + (e.tr === 1 ? "Math.min(P[0]," + B.W + "-P[0],P[1]," + B.H + "-P[1])" : "length([P[0],P[1]],[" + B.W / 2 + "," + B.H / 2 + "])") + "/" + r + ",t=1-Math.max(0,Math.min(1,q));t=t*t*(3-2*t);";
    }
    // place, turn, brightness and trigger, the same for every element. ph: phase of the shimmer
    function place(g, e, ph, d, x, y, mult) {
        var u = B.u, b = cl(e.b * (mult === undefined ? 1 : mult), 0, 100), op = tr(g, "Group Opacity"), code = "";
        d = d === undefined ? e.d : d; x = (x || 0) + e.x * u; y = (y || 0) + e.y * u;
        if (Math.abs(d) > 0.01) tr(g, "Position").expression = posExpr(d, x, y); else if (x || y) tr(g, "Position").setValue([x, y]);
        if (e.ar) tr(g, "Rotation").expression = AXIS + "(v[0]||v[1]?Math.atan2(v[1],v[0])*57.29578:0)+" + fx(e.r); else if (e.r) tr(g, "Rotation").setValue(e.r);
        op.setValue(b);
        var f = "value";
        if (e.a > 0) { code += "var s=time*effect('Shimmer Speed')(1)/100,n=0.5+0.25*Math.sin(s*5.1+" + fx(ph) + ")+0.25*Math.sin(s*8.3+" + fx(ph * 2.7 + 1) + ");"; f += "*(1-" + fx(e.a / 100) + "*n)"; }
        if (e.tr && e.tb !== 100) { code += trigger(e); f += "*(1+" + fx(e.tb / 100 - 1) + "*t)"; }
        if (code) op.expression = code + "Math.max(0,Math.min(100," + f + "))";
        if (e.tr && e.ts !== 100) tr(g, "Scale").expression = trigger(e) + "value*(1+" + fx(e.ts / 100 - 1) + "*t)";
    }
    // Rays: thin triangles around the light in one path. rnd lengths, w: thickness
    function rays(n, r, w, vary, R, turn) {
        var p = [], i, a, st = Math.PI * 2 / n, len;
        for (i = 0; i < n; i++) {
            a = i * st + (vary && !turn ? (R() - 0.5) * st * 1.4 * vary : 0) + (turn || 0); len = r * (1 - vary * R() * 0.85);
            p.push([Math.cos(a - st / 2) * w, Math.sin(a - st / 2) * w], [Math.cos(a) * len, Math.sin(a) * len]);
        }
        return p;
    }
    function polygon(v, k, r) {       // slightly curved blades, like a real iris
        if (k < 3) { ellipse(v, r * 2, r * 2); return; }
        var P = [], I = [], O = [], i, a, h = 4 / 3 * Math.tan(Math.PI / 2 / k) * r;
        for (i = 0; i < k; i++) { a = i / k * Math.PI * 2 - Math.PI / 2; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
        for (i = 0; i < k; i++) {
            var n = P[(i + 1) % k], q = P[(i + k - 1) % k], x = P[i]; a = i / k * Math.PI * 2 - Math.PI / 2;
            O.push([(n[0] - x[0]) / 3 * 0.75 - Math.sin(a) * h * 0.25, (n[1] - x[1]) / 3 * 0.75 + Math.cos(a) * h * 0.25]);
            I.push([(q[0] - x[0]) / 3 * 0.75 + Math.sin(a) * h * 0.25, (q[1] - x[1]) / 3 * 0.75 - Math.cos(a) * h * 0.25]);
        }
        path(v, P, I, O);
    }
    // One iris disc. e.w: how bright its middle is against its rim, e.e: softness of the rim
    function disc(v, e, r, c1, c2, sides) {
        var mid = e.w / 100, soft = cl(e.e / 100, 0.02, 1), i, n, cols = [[0, c1], [1, c2]];
        if (e.m) { cols = []; for (i = 0; i <= 4; i++) cols.push([0.6 + i * 0.1, mix(c2, spectrum(i / 4), e.m / 100)]); cols.unshift([0, c1]); }
        if (sides < 3) { ellipse(v, r * 2, r * 2); fill(v, r, cols, [[0, mid * 0.8], [cl(0.96 - soft * 0.6, 0.1, 0.96), mid + (1 - mid) * 0.35], [cl(1 - soft * 0.35, 0.3, 0.985), 1], [1, 0]]); return; }
        n = soft > 0.05 ? 3 : 1;
        for (i = 0; i < n; i++) { var g = group(v, "Blade " + (i + 1)), q = box(g), rr = r * (1 - soft * 0.22 * i / Math.max(1, n - 1)); polygon(q, sides, rr); fill(q, rr, cols, [[0, mid / n], [0.55, (mid + 0.15) / n], [1, 1 / n]]); }
    }

    var DRAW = {
        glow: function (root, e) {
            var g = group(root, e.n), v = box(g), r = e.s * B.u / 2, p = 1.3 + (100 - e.e) / 100 * 6, hot = 0.3 + e.b / 45, O = [], i, S = [0, 0.04, 0.09, 0.16, 0.25, 0.36, 0.5, 0.66, 0.82, 1];
            ellipse(v, r * 2, r * 2);
            for (i = 0; i < S.length; i++) O.push([S[i], (1 - Math.exp(-hot * Math.pow(1 - S[i], p) * (1 - 0.55 * S[i]))) / (1 - Math.exp(-hot))]);      // the brighter, the wider the hot middle, always with a soft edge
            var a = col(e.c), z = col(e.c2); fill(v, r, [[0, mix(a, [1, 1, 1], e.b / 110)], [0.05, a], [0.16, mix(a, z, 0.3)], [0.45, z], [1, z]], O);
            place(g, e, 1); if (e.w < 100) squash(g, e.w);
        },
        streak: function (root, e) {
            var n = Math.max(1, Math.round(e.k)), R = rnd(e.sd), r = e.s * B.u / 2, G = group(root, e.n), V = box(G), i, j;
            for (i = 0; i < n; i++) {
                var len = r * (1 - e.v / 100 * R() * 0.8), a = n > 1 ? i * 180 / n + (R() - 0.5) * e.v * 0.9 : 0;
                for (j = 0; j < 2; j++) {        // a wide soft line and a thin hot one in it
                    var g = group(V, j ? "Core" : "Line"), v = box(g), q = j ? len * 0.62 : len;
                    ellipse(v, q * 2, q * 2); fill(v, q, TWO(j ? { c: "#ffffff", c2: e.c } : e), [[0, 1], [0.08, 0.62], [0.3, 0.26], [0.65, 0.07], [1, 0]]);
                    tr(g, "Scale").setValue([100, e.w * (j ? 0.45 : 1.4)]); if (a) tr(g, "Rotation").setValue(a);
                }
            }
            place(G, e, 2);
        },
        ring: function (root, e) { var g = group(root, e.n), v = box(g), r = e.s * B.u / 2; ellipse(v, r * 2, r * 2); band(v, e, r, 1); place(g, e, 3); },
        hoop: function (root, e) {
            var G = group(root, e.n), V = box(G), r = e.s * B.u / 2, A = cl(e.g, 5, 360), n = A >= 359 ? 1 : 7, i, j;
            if (n === 1) { ellipse(V, r * 2, r * 2); band(V, e, r, 1); }
            else for (i = 0; i < n; i++) {           // stacked arcs, each longer than the last: the ends fade out
                var h = A / 2 * (i + 1) / n * Math.PI / 180, P = [], N = Math.max(4, Math.ceil(h / 0.09)), g = group(V, "Arc " + (i + 1)), v = box(g), ro = r * 1.02 / Math.cos(h / N), ri = r * Math.max(0.02, 1 - e.w / 100 * 1.15);
                for (j = -N; j <= N; j++) P.push([Math.cos(j / N * h) * ro, Math.sin(j / N * h) * ro]);
                for (j = N; j >= -N; j--) P.push([Math.cos(j / N * h) * ri, Math.sin(j / N * h) * ri]);
                path(v, P); band(v, e, r, 1 / n);
            }
            place(G, e, 4);
        },
        iris: function (root, e) { var g = group(root, e.n); disc(box(g), e, e.s * B.u / 2, col(e.c), col(e.c2), Math.round(e.k)); place(g, e, 5); },
        multi: function (root, e) {
            var n = cl(Math.round(e.k), 1, 40), R = rnd(e.sd), V = e.v / 100, i;
            for (i = 0; i < n; i++) {
                var q = R(), size = e.s * (1 + V * (q * q * 2.2 - 0.6)), d = e.d + (n > 1 ? (i / (n - 1) - 0.5) * 190 : 0) + (R() - 0.5) * 40 * V, t = R(), g = group(root, e.n + " " + (i + 1));
                disc(box(g), e, Math.max(4, size * B.u / 2), mix(col(e.c), col(e.c2), t), mix(col(e.c), col(e.c2), t), Math.round(e.g));
                place(g, e, 6 + i, d, 0, 0, 1 - V * 0.75 * R());
            }
        },
        glint: function (root, e) { star(root, e, 0.02, false); },
        spikes: function (root, e) { star(root, e, 0.035, true); },
        shimmer: function (root, e) { star(root, e, 0.09, true); },
        sparkle: function (root, e) {
            var n = cl(Math.round(e.k), 3, 300), R = rnd(e.sd), sets = e.a > 0 ? 3 : 1, r = e.s * B.u / 2, i, s, V = e.v / 100;
            for (s = 0; s < sets; s++) {
                var g = group(root, e.n + (sets > 1 ? " " + (s + 1) : "")), v = box(g), P = [], m = Math.ceil(n / sets);
                for (i = 0; i < m; i++) {       // short dashes that point at the light, joined through the middle by zero-width lines
                    var a = (i + s / sets) / m * Math.PI * 2 + (R() - 0.5) * V * 0.4, x = r * (0.25 + 0.7 * Math.pow(R(), 0.8)), L = r * 0.09 * (1 - V * R() * 0.8), h = (0.6 + e.w / 22) * B.u * (1 - V * R() * 0.6), C = Math.cos(a), S = Math.sin(a);
                    P.push([0, 0], [C * (x - L), S * (x - L)], [C * x - S * h, S * x + C * h], [C * (x + L), S * (x + L)], [C * x + S * h, S * x - C * h], [C * (x - L), S * (x - L)]);
                }
                path(v, P); fill(v, r, TWO(e), [[0, 0], [0.16, 0.5], [0.4, 1], [1, 0.05]]); place(g, e, 9 + s * 2.1);
            }
        },
        caustic: function (root, e) {       // a crescent, bright where it is thickest
            var g = group(root, e.n), v = box(g), r = e.s * B.u / 2, k = 0.5523, off = r * 2 * cl(e.w, 3, 97) / 100, P, I, O;
            var m = r - off;       // inner side of the crescent on the axis
            P = [[0, -r], [r, 0], [0, r], [m, 0]]; I = [[(m) * k, 0], [0, -k * r], [k * r, 0], [0, k * r]]; O = [[k * r, 0], [0, k * r], [m * k, 0], [0, -k * r]];
            path(v, P, I, O); fill(v, r * 1.75, TWO(e), [[0, 1], [0.15, 0.55], [0.5, 0.2], [1, 0]], r); place(g, e, 7);
        },
        orbs: function (root, e) {       // dust on the lens: stays in the frame, lights up around the light
            var g = group(root, e.n), v = box(g), D = group(v, "Dust", true), q = box(D), n = cl(Math.round(e.k), 1, 200), R = rnd(e.sd), i, V = e.v / 100;
            for (i = 0; i < n; i++) { var z = e.w * B.u * (1 - V * Math.pow(R(), 0.6) * 0.92); ellipse(q, z, z, R() * B.W, R() * B.H); }
            tr(D, "Position").expression = "var p=fromComp([0,0,0]);[p[0],p[1]]";
            fill(v, e.s * B.u / 2, TWO(e), [[0, 1], [0.35, 0.5], [0.7, 0.15], [1, 0]]);
            var x = copy(e); x.d = x.r = x.ar = x.x = x.y = 0; if (x.ts !== 100) x.ts = 100; place(g, x, 8);
        }
    };
    function squash(g, w) { var s = tr(g, "Scale"), x = s.expression; s.setValue([100, w]); if (x) s.expression = x; }
    function band(v, e, r, k) {       // a ring of light w % thick at the rim, white to rainbow
        var a = cl(1 - e.w / 100, 0, 0.98), cols = [], i, c = col(e.c), m = (1 - a);
        for (i = 0; i <= 6; i++) cols.push([a + m * i / 6, mix(c, spectrum(i / 6), e.m / 100)]);
        fill(v, r, cols, e.m > 60 ? [[0, 0], [a, 0], [a + m * 0.2, 0.7 * k], [a + m * 0.5, 0.75 * k], [a + m * 0.82, k], [1, 0]] : [[0, 0], [a, 0], [a + m * 0.35, 0.75 * k], [a + m * 0.6, k], [a + m * 0.85, 0.45 * k], [1, 0]]);
    }
    function star(root, e, thick, many) {
        var n = cl(Math.round(e.k), 1, 400), R = rnd(e.sd), sets = e.a > 0 && n >= 6 ? 3 : 1, r = e.s * B.u / 2, s, w = Math.max(0.6 * B.u, r * thick * e.w / (many ? 60 : 3) * 0.5);
        for (s = 0; s < sets; s++) {
            var g = group(root, e.n + (sets > 1 ? " " + (s + 1) : "")), v = box(g), m = Math.max(1, Math.round(n / sets)), soft = e.t === "shimmer";
            path(v, m === 1 ? [[0, -w], [r, 0], [0, w], [-w, 0]] : rays(m, r, m === 2 ? w * 0.7 : w, e.v / 100, R, sets > 1 ? s / sets * Math.PI * 2 / m + (many ? R() * 0.3 : 0) : 0));
            fill(v, r, TWO(e), soft ? [[0, 0.55], [0.15, 0.32], [0.45, 0.12], [1, 0]] : [[0, 1], [0.12, 0.72], [0.4, 0.26], [0.75, 0.07], [1, 0]]);
            place(g, e, 1 + s * 2.1);
        }
    }

    // ---------------------------------------------------------------- the layer
    function ctl(l, name, match, v) { var P = l.property("ADBE Effect Parade"), e = P.property(name); if (!e) { e = P.addProperty(match); e.name = name; if (v !== undefined) e.property(1).setValue(v); } return e; }
    // The light: the layer's own position, or the chosen source layer (null, light, any layer) seen through the camera
    var SRC = "var S=effect('Source Layer')(1),on=false;try{on=S.index!==thisLayer.index;}catch(e){}";
    var POS = SRC + "var r=value;if(on){var q;try{q=S.toComp(S.anchorPoint);}catch(e){q=S.toComp([0,0,0]);}if(isFinite(q[0]+q[1]))r=[q[0],q[1]];}r";
    function opac(W, H) {
        return "var f=Math.min(1,Math.max(0,effect('Brightness')(1)/100)),A=effect('Flicker Amount')(1)/100,E=effect('Edge Fade')(1).value,P=toComp([0,0,0]);" +
            "if(A>0){var s=time*effect('Flicker Speed')(1),k=index*3.7;f*=1-A*(0.5+0.22*Math.sin(s*6.3+k)+0.16*Math.sin(s*14.7+k*2)+0.12*Math.sin(s*31.1+k*3));}" +
            "if(E>0){var o=Math.max(-P[0],P[0]-" + W + ",-P[1],P[1]-" + H + ",0)/" + fx(H / 100) + ";f*=Math.max(0,1-o/E);}" +
            // hidden behind a layer: its opacity (or brightness) at the light, over a small area so that it goes out softly
            "var O=effect('Occlusion Layer')(1),h=false;try{h=O.index!==thisLayer.index;}catch(e){}" +
            "if(h&&P[0]>-50&&P[0]<" + (W + 50) + "&&P[1]>-50&&P[1]<" + (H + 50) + "){var m=O.sampleImage(O.fromComp([P[0],P[1],0]),[" + fx(H / 135) + "," + fx(H / 135) + "],true,time);f*=1-Math.min(1,effect('Occlude by Brightness')(1)==1?m[3]*(0.3*m[0]+0.59*m[1]+0.11*m[2]):m[3]);}" +
            // a source behind the camera gives no flare
            SRC + "if(on){try{var z=thisComp.activeCamera.fromWorld(S.toWorld([0,0,0]))[2];if(S.threeDLayer!==false&&z<=0)f=0;}catch(e){}}" +
            "value*f";
    }
    function setup(l, c) {
        var X = l.property("ADBE Transform Group"), T;
        ctl(l, "Source Layer", "ADBE Layer Control"); ctl(l, "Center", "ADBE Point Control", [c.width / 2, c.height / 2]);
        ctl(l, "Brightness", "ADBE Slider Control", 100); ctl(l, "Tint", "ADBE Color Control", [1, 1, 1, 1]);
        ctl(l, "Shimmer Speed", "ADBE Slider Control", 100); ctl(l, "Flicker Amount", "ADBE Slider Control", 0); ctl(l, "Flicker Speed", "ADBE Slider Control", 1);
        ctl(l, "Edge Fade", "ADBE Slider Control", 0); ctl(l, "Occlusion Layer", "ADBE Layer Control"); ctl(l, "Occlude by Brightness", "ADBE Checkbox Control", 0);
        T = ctl(l, "Flare Tint", "ADBE CHANNEL MIXER"); [["Red-Red", 0], ["Green-Green", 1], ["Blue-Blue", 2]].forEach(function (p) { T.property(p[0]).expression = "effect('Tint')(1)[" + p[1] + "]*100"; });
        T = ctl(l, "Flare Boost", "Levels (Individual Controls)"); T.property("Alpha").property("Alpha Input White").expression = "1/Math.max(1,effect('Brightness')(1)/100)";
        X.property("ADBE Position").expression = POS; X.property("ADBE Opacity").expression = opac(c.width, c.height);
    }
    function redraw(l, o) {
        var c = l.containingComp, root = l.property("ADBE Root Vectors Group"), i, solo = o.els.some(function (e) { return e.solo; });
        B = { l: l, o: o, W: c.width, H: c.height, u: c.height / 1080 * (o.size === undefined ? 100 : o.size) / 100 };
        for (i = root.numProperties; i >= 1; i--) root.property(i).remove();
        o.els.forEach(function (e) { if (!e.h && (!solo || e.solo)) DRAW[e.t](root, e); });
        write(l, o);
    }
    function flareOf(pr) { return { v: 1, name: pr.name, hue: 0, sat: 100, size: 100, els: copy(pr.els) }; }
    function createFlare(c, o, src) {
        var l = c.layers.addShape(); l.name = (src ? src.name + " " : "") + "Flare - " + o.name;
        l.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
        l.property("ADBE Transform Group").property("ADBE Position").setValue([c.width * 0.3, c.height * 0.32]);
        l.blendingMode = BlendingMode.ADD; setup(l, c); redraw(l, o);
        if (src) l.property("ADBE Effect Parade").property("Source Layer").property(1).setValue(src.index);
        return l;
    }
