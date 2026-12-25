// 億女式・金運の封印 詳細診断：動き。文章は data.js
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var IDS = [1, 2, 3, 4, 5, 6], N = QUESTIONS.length;
  var K_DRAFT = "okujo-fuin-draft", K_LOG = "okujo-fuin-log";

  // ---- 端末の中だけに残す（使えない設定でも診断は動く）
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function okAns(a) { return a && typeof a === "object" && Object.keys(a).every(function (k) { return a[k] >= 0 && a[k] <= 3; }); }
  function getLog() {
    var l = load(K_LOG);
    return Array.isArray(l) ? l.filter(function (r) { return r && okAns(r.a) && Object.keys(r.a).length === N && Array.isArray(r.rank) && r.rank.length > 1; }) : [];
  }

  // ---- 計算
  function scoresOf(a) {
    var s = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    QUESTIONS.forEach(function (q) { s[q.t] += a[q.id] || 0; });
    return s;
  }
  function kindOf(s) {
    var v = IDS.map(function (t) { return s[t]; });
    if (Math.max.apply(0, v) <= 5) return "shallow";
    if (Math.min.apply(0, v) >= 9) return "strong";
    return "normal";
  }
  // 決まっている順位に続く、次の候補（同点なら2つ以上）
  function candidates(s, rank) {
    var rest = IDS.filter(function (t) { return rank.indexOf(t) < 0; });
    var m = Math.max.apply(0, rest.map(function (t) { return s[t]; }));
    return rest.filter(function (t) { return s[t] === m; });
  }
  // 強い順。同点の時は、本人が選んだ順
  function order(s, rank) {
    var at = function (t) { var i = rank.indexOf(t); return i < 0 ? 9 : i; };
    return IDS.slice().sort(function (a, b) { return s[b] - s[a] || at(a) - at(b) || a - b; });
  }
  function level(p) { for (var i = 0; i < LEVELS.length; i++) if (p <= LEVELS[i].max) return i; return LEVELS.length - 1; }

  // ---- 画面
  var ans = {}, pos = 0, rank = [], locked = false;
  function show(id) {
    ["intro", "quiz", "pause", "result"].forEach(function (x) { $(x).hidden = x !== id; });
    window.scrollTo(0, 0);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }).replace(/\d-\d/g, '<span class="nb">$&</span>'); }
  function ps(a) { return a.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join(""); }
  function dateStr(ms) { var d = new Date(ms); return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日"; }
  function nameOf(r) { return kindOf(scoresOf(r.a)) === "shallow" ? SHALLOW.name : TYPES[r.rank[0]].name; }

  function intro() {
    var d = load(K_DRAFT), log = getLog(), box = $("resume");
    var on = d && okAns(d.a) && d.pos > 0 && d.pos <= N;
    box.hidden = !on;
    if (on) {
      box.innerHTML = '<button class="btn" type="button">続きから（' + Math.min(d.pos + 1, N) + "問目）</button>";
      box.firstChild.onclick = function () { ans = d.a; pos = d.pos; rank = []; if (pos >= N) pause(N); else ask(); };
    }
    $("start").textContent = on ? "最初からやり直す" : log.length ? "もう一度診断する" : "診断をはじめる";
    $("start").className = on ? "btn sub" : "btn";
    var rec = $("records");
    rec.hidden = !log.length;
    if (log.length) {
      rec.innerHTML = "<h2>これまでの結果</h2><ul>" + log.map(function (r, i) {
        return '<li><button type="button" data-i="' + i + '"><span>' + dateStr(r.d) + "</span><span>" + nameOf(r) + "</span></button></li>";
      }).reverse().join("") + "</ul>";
      rec.onclick = function (e) { var b = e.target.closest("button"); if (b) result(log[+b.dataset.i], log[+b.dataset.i - 1]); };
    }
    document.title = "億女式・金運の封印 詳細診断";
    show("intro");
  }

  function card(text, opts, chosen, pick) {
    var body = $("qbody");
    $("qtext").innerHTML = "<span>" + esc(text) + "</span>";
    applyPhrase($("qtext"));
    $("opts").innerHTML = "";
    opts.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "opt" + (o.v === chosen ? " on" : "");
      b.dataset.v = o.v;
      b.setAttribute("aria-pressed", o.v === chosen);
      b.innerHTML = "<i></i><span>" + esc(o.w) + "</span>";
      applyPhrase(b.lastChild);
      b.onclick = function () {
        if (locked) return;           // 二度押しで問いを飛ばさない
        locked = true;
        Array.prototype.forEach.call($("opts").children, function (x) { x.classList.toggle("on", x === b); });
        setTimeout(function () { locked = false; pick(o.v); }, 170);
      };
      $("opts").appendChild(b);
    });
    body.classList.remove("fadein"); void body.offsetWidth; body.classList.add("fadein");
    show("quiz");
    $("qtext").focus({ preventScroll: true });
  }

  function progress(n) {
    $("bar").setAttribute("aria-valuenow", n);
    Array.prototype.forEach.call($("bar").children, function (x, i) {
      x.style.setProperty("--v", Math.max(0, Math.min(10, n - i * 10)) * 10 + "%");
    });
  }

  function ask() {
    var q = QUESTIONS[pos];
    $("count").innerHTML = "<b>" + (pos + 1) + "</b> / " + N;
    $("back").textContent = "戻る";
    $("back").onclick = function () { if (locked) return; if (pos === 0) intro(); else { pos--; ask(); } };
    progress(pos);
    card(q.q, [3, 2, 1, 0].map(function (v) { return { v: v, w: LABELS[v] }; }), ans[q.id], function (v) {
      ans[q.id] = v; pos++;
      save(K_DRAFT, { a: ans, pos: pos });
      if (BREAKS[pos]) pause(pos); else ask();
    });
  }

  function pause(n) {
    $("ptitle").textContent = BREAKS[n].h;
    $("ptext").textContent = BREAKS[n].p;
    $("next").textContent = n < N ? "続ける" : "結果を視る";
    $("next").onclick = function () { if (n < N) ask(); else { rank = []; decide(); } };
    $("pback").onclick = function () { pos = n - 1; ask(); };
    show("pause");
    $("ptitle").focus({ preventScroll: true });
  }

  // 1番目と2番目を決める。同点の時だけ、もう1問聞く
  function decide() {
    var s = scoresOf(ans);
    if (kindOf(s) === "shallow") {
      rank = IDS.slice().sort(function (a, b) { return s[b] - s[a]; }).slice(0, 2);
      return finish();
    }
    while (rank.length < 2) {
      var c = candidates(s, rank);
      if (c.length > 1) return tie(c);
      rank.push(c[0]);
    }
    finish();
  }
  function tie(c) {
    var first = rank.length === 0;
    $("count").textContent = "もう1つだけ";
    $("back").onclick = function () { if (!locked) { rank = []; pause(N); } };
    progress(N);
    var t = first ? "同じ強さの封印がありました。最近いちばん困ったのは" + (c.length === 2 ? "どっち？" : "どれ？")
                  : "では、その次に困ったのは" + (c.length === 2 ? "どっち？" : "どれ？");
    if (!first && s1unique()) t = "2番目に強い封印が並びました。最近困ったのは" + (c.length === 2 ? "どっち？" : "どれ？");
    card(t, c.map(function (x) { return { v: x, w: TIE[x] }; }), null, function (v) {
      rank.push(v);
      if (first && c.length === 2) rank.push(c[0] === v ? c[1] : c[0]);
      decide();
    });
  }
  function s1unique() { return candidates(scoresOf(ans), []).length === 1; }

  function finish() {
    var log = getLog(), prev = log[log.length - 1];
    var r = { d: Date.now(), a: ans, rank: rank.slice(0, 2) };
    log.push(r);
    r.saved = save(K_LOG, log.slice(-20));
    drop(K_DRAFT);
    ans = {}; pos = 0; rank = [];
    result(r, prev);
  }

  // ---- 六角形（SVG）
  function pt(i, r, cx, cy) { var a = Math.PI / 3 * i - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  function poly(f, cx, cy) { return IDS.map(function (t, i) { return pt(i, f(t), cx, cy).map(function (v) { return v.toFixed(1); }).join(","); }).join(" "); }
  function rad(R) { return function (s) { return function (t) { return R * (0.06 + 0.94 * s[t] / 15); }; }; }
  function radar(s, old, top) {
    var cx = 170, cy = 150, R = 96, h = "";
    h += '<polygon points="' + poly(function () { return R; }, cx, cy) + '" fill="#0d1a40" stroke="rgba(232,197,129,.55)"/>';
    [1, 2, 3, 4].forEach(function (k) { h += '<polygon points="' + poly(function () { return R * k / 5; }, cx, cy) + '" fill="none" stroke="rgba(232,197,129,.2)"/>'; });
    if (old) h += '<polygon points="' + poly(rad(R)(old), cx, cy) + '" fill="none" stroke="#a9b9ee" stroke-width="2" stroke-dasharray="5 4"/>';
    h += '<polygon points="' + poly(rad(R)(s), cx, cy) + '" fill="rgba(232,197,129,.36)" stroke="#e8c581" stroke-width="2.5" stroke-linejoin="round"/>';
    IDS.forEach(function (t, i) {
      var p = pt(i, rad(R)(s)(t), cx, cy), l = pt(i, R + 16, cx, cy), on = t === top;
      h += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (on ? 5.5 : 3.5) + '" fill="#f8e7bd"/>';
      var an = i === 0 || i === 3 ? "middle" : i < 3 ? "start" : "end";
      var x = i === 0 || i === 3 ? cx : i < 3 ? l[0] - 8 : l[0] + 8;
      var y = i === 0 ? l[1] - 14 : i === 3 ? l[1] + 14 : l[1] + (i === 1 || i === 5 ? -14 : 20);
      h += '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + an + '" font-size="15" fill="' + (on ? "#f8e7bd" : "#f6efe0") + '">' + TYPES[t].short + "</text>";
    });
    var label = IDS.map(function (t) { return TYPES[t].short + "は" + LEVELS[level(s[t])].w; }).join("、");
    return '<svg class="radar" viewBox="0 0 340 300" role="img" aria-label="6つの封印の強さ。' + label + '">' + h + "</svg>";
  }

  // ---- お金のどの場面で出るか（その人の答えから最大4つ）
  function scenes(r) {
    var list = QUESTIONS.map(function (q, i) {
      var v = r.a[q.id], w = q.t === r.rank[0] ? .9 : q.t === r.rank[1] ? .5 : 0;
      return { q: q, v: v, w: v + w - i / 1000 };
    }).filter(function (x) { return x.v >= 2; }).sort(function (a, b) { return b.w - a.w; });
    var out = [], usedC = {}, usedS = {};
    list.forEach(function (x) { if (out.length < 4 && !usedC[x.q.c]) { usedC[x.q.c] = usedS[x.q.s] = 1; out.push(x); } });
    list.forEach(function (x) { if (out.length < 4 && out.indexOf(x) < 0 && !usedS[x.q.s]) { usedS[x.q.s] = 1; out.push(x); } });
    return out.sort(function (a, b) { return b.w - a.w; });
  }

  // ---- 前回との比べ
  function compare(r, prev) {
    var s = scoresOf(r.a), o = scoresOf(prev.a), k = kindOf(s), ko = kindOf(o), t = r.rank[0], u = prev.rank[0];
    var a = LEVELS[level(o[u])].w, b = LEVELS[level(s[u])].w, up = 0, down = 0, p = [];
    IDS.forEach(function (x) { if (s[x] > o[x]) up++; if (s[x] < o[x]) down++; });
    if (k === "shallow" && ko === "shallow") p.push("前回も今回も、どの封印も浅いままです。");
    else if (k === "shallow") p.push("前回いちばん強かった「" + TYPES[u].name + "」は、「" + a + "」から「" + b + "」になりました。今は、どの封印もあなたを強く引き止めていません。");
    else if (ko === "shallow") p.push("前回はどの封印も浅く出ていました。今回は「" + TYPES[t].name + "」が前に出ています。");
    else if (t !== u) p.push("いちばん強い封印が、「" + TYPES[u].name + "」から「" + TYPES[t].name + "」に替わりました。" + (s[u] < o[u] ? "前に出ていた封印が静かになると、奥にいた声が聞こえるようになります。" : "最近の暮らしで、別の場面が気になっているしるしです。") + "読むページも、" + TYPES[t].page + "に替えてください。");
    else if (s[t] < o[t]) p.push("いちばん強い封印は前回と同じ「" + TYPES[t].name + "」。" + (a !== b ? "強さは「" + a + "」から「" + b + "」に変わりました。" : "段階は「" + b + "」のままですが、中の点は少し下がっています。"));
    else if (s[t] > o[t]) p.push("いちばん強い封印は、前回と同じ「" + TYPES[t].name + "」。前回より強く出ています。");
    else p.push("いちばん強い封印も、その強さも前回と同じです。");
    if (up > down) p.push("強く出た封印が増えても、後戻りと決めないでください。前は気づかず通り過ぎていた声に気づけるようになると、「よくある」が増えます。");
    p.push("点よりも見てほしいのは、第1章で渡した、お金の緊張度と、口ぐせに気づく早さです。1日たって気づいていたものに、その場で気づけた。それは、この図に出てこない変化です。");
    return '<div class="sec" id="cmp"><h3>前回（' + dateStr(prev.d) + "）と比べて</h3>" + ps(p.slice(0, 1)) + '<ul class="cmp">' + IDS.map(function (x) {
      var A = LEVELS[level(o[x])].w, B = LEVELS[level(s[x])].w;
      return "<li><b class=\"min\">" + TYPES[x].short + "</b><span>" + (A === B ? "<b>" + B + "</b>のまま" : A + " から <b>" + B + "</b>") + "</span></li>";
    }).join("") + "</ul>" + ps(p.slice(1)) + "</div>";
  }

  // ---- 結果
  function result(r, prev) {
    var s = scoresOf(r.a), kind = kindOf(s), sh = kind === "shallow", t = r.rank[0], u = r.rank[1];
    var T = sh ? SHALLOW : TYPES[t], old = prev ? scoresOf(prev.a) : null, h = "";
    var key = sh ? "uke" : T.key;

    h += '<div class="top' + (sh ? " shallow" : "") + '"><img src="img/' + (sh ? "lounge" : "type" + t) + '.jpg" alt=""></div>';
    h += '<div class="head"><small>' + dateStr(r.d) + "の結果　" + (sh ? "6つの封印を視て" : "いちばん強い封印") + '</small><h2 class="gold" tabindex="-1">' + T.name + '</h2><p class="catch">' + esc(T.catch) + "</p></div>";
    if (kind === "strong") h += '<div class="strong6"><h3>' + ALLSTRONG.h + "</h3>" + ps(ALLSTRONG.p) + "</div>";

    h += '<div class="sec" id="s-form"><h3>' + (sh ? "今のあなたの姿" : "この封印の姿") + "</h3>" + ps(T.form);
    if (!sh) h += '<div class="why"><img src="img/hands.jpg" alt="" loading="lazy"><div><h4>なぜ生まれて、何を守ってきたか</h4>' + ps(T.why) + '<p class="small">子どもの頃に思い当たることがなくても大丈夫。大人になってから、苦しかった時期に生まれる封印もあります。</p></div></div>';
    h += "</div>";

    h += '<div class="sec" id="s-six"><h3>6つの封印の強さ</h3>' + radar(s, old, sh ? 0 : t);
    if (old) h += '<p class="legend"><span><i></i>今回</span><span><i class="old"></i>前回</span></p>';
    h += '<ul class="lv">' + order(s, r.rank).map(function (x, i) {
      var L = LEVELS[level(s[x])];
      return "<li><b>" + TYPES[x].no + " " + TYPES[x].short + "</b><em>" + L.w + '</em><div class="m" style="grid-column:1/-1;--v:' + Math.round(s[x] / 15 * 100) + '%"></div>' + (!sh && i < 2 ? "<span>" + L.d + "</span>" : "") + "</li>";
    }).join("") + "</ul></div>";
    if (prev) h += compare(r, prev);

    if (!sh) {
      var P = PAIRS[t + "-" + u];
      h += '<div class="sec" id="s-pair"><h3>2番目の封印との組み合わせ</h3><div class="second"><img src="img/type' + u + '.jpg" alt=""><div><small>2番目に強い封印</small><b>' + TYPES[u].name + "</b><small>" + esc(TYPES[u].catch) + "</small></div></div>";
      h += '<p class="pairh">' + esc(P.h) + "</p><p>" + esc(P.p) + "</p>";
      if (s[u] <= 5) h += '<p class="small">2番目の強さは「' + LEVELS[level(s[u])].w + "」です。いちばん強い封印が出た日だけ、一緒に気にしてください。</p>";
      h += "</div>";
    }

    var sc = scenes(r);
    if (sc.length) {
      h += '<div class="sec" id="s-scene"><h3>' + (sh ? "ときどき顔を出す場面" : "お金のどの場面で出てくるか") + "</h3>" + sc.map(function (x) {
        return '<div class="scene"><h4>' + x.q.s + '</h4><p class="a">「' + LABELS[x.v] + "」と答えた問い：" + esc(x.q.q) + "</p><p>" + esc(x.q.m) + "</p></div>";
      }).join("") + "</div>";
    }

    h += '<div class="sec" id="s-key"><h3>最初に使う鍵は「' + KEYS[key] + '」</h3><ul class="keys">' + ["kaesu", "mochi", "uke"].map(function (k) { return "<li" + (k === key ? ' class="on"' : "") + ">" + KEYS[k] + "</li>"; }).join("") + "</ul><p>" + esc(T.keyWhy) + "</p>";
    if (!sh) h += '<ol class="route">' + T.route.map(function (x) { return "<li><b>" + KEYS[x[0]] + "</b><span>" + esc(x[1]) + "</span></li>"; }).join("") + '</ol><p class="small">3つの鍵の並びは「返す→持ち替える→受け取る」です。どこから入ると動きやすいかは、型によって違います。</p>';
    h += "</div>";

    h += '<div class="sec" id="s-today"><h3>今日やる小さなこと</h3><p>' + esc(T.today) + '</p><div class="word"><small>' + T.wordWhen + "、自分に言う言葉</small><p>「" + esc(T.word) + "」</p></div></div>";
    h += '<div class="sec" id="s-drop"><h3>今は手放していいやり方</h3><dl class="drop">' + T.drop.map(function (d) { return "<dt>" + esc(d[0]) + "</dt><dd>" + esc(d[1]) + "</dd>"; }).join("") + "</dl></div>";

    var rd = sh
      ? [["第4章", "封印別に並べ直した、花園のワークの表。楽しそうなものを1つ", 1], ["第1章", "お金の緊張度。気持ちが揺れた日のために"], ["第5章", "2027年、金運を巡らせつづけるために"]]
      : [["第1章", "6つの封印と、お金の緊張度"], ["第2章", "封印をほどく、3つの鍵"], ["第3章", T.page + "。ここをいちばんゆっくり", 1], ["第4章", "動きだした金運を、また眠らせないために"]];
    h += '<div class="sec" id="s-read"><h3>noteはここから読む</h3><ol class="read">' + rd.map(function (x) { return "<li" + (x[2] ? ' class="me"' : "") + "><b>" + x[0] + "</b><span>" + x[1] + "</span></li>"; }).join("") + "</ol>";
    if (!sh) h += '<p class="small">型のページで「ん？」となったら、' + esc(T.help[0]) + "の「" + T.help[1] + "」の説明へ。2番目の封印のページ（" + esc(TYPES[u].page) + "）は、" + esc(T.page) + "をひと通りやって、もう一度診断した後で大丈夫です。</p>";
    h += "</div>";

    h += '<div class="letter"><h3>億り女ちゃんからの手紙</h3>' + ps(T.letter) + '<p class="sign">億り女ちゃん</p></div>';
    h += '<div class="save"><button class="btn" type="button" id="mk">結果を画像で保存する</button><button class="btn sub" type="button" id="home">最初の画面へ</button>';
    h += '<p class="fine left">' + (r.saved === false ? "この端末の設定では結果を残せませんでした。画像で保存しておいてください。" : "結果は、このスマホの同じブラウザに残っています。noteの第5章まで進んだら、もう一度受けて比べてください。履歴を消すと結果も消えるので、画像でも残しておくと安心です。") + "</p>";
    h += '<p class="fine left">この診断は、億り女ちゃんが花園の声から作ったものです。心理テストではありません。</p></div>';

    var box = $("result");
    box.innerHTML = h;
    box.querySelectorAll("h2,h3,h4,.catch,.pairh,.second,.route span,.word,.drop dt,.read span").forEach(applyPhrase);
    $("mk").onclick = function () { openShot(r, this); };
    $("home").onclick = intro;
    document.title = T.name + "｜億女式・金運の封印 詳細診断";
    show("result");
    box.querySelector(".head h2").focus({ preventScroll: true });
  }

  // ---- 結果の画像（1080×1620）
  function img(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function wrap(c, text, w) {
    var out = [], line = "";
    phrases(text).forEach(function (p) {
      if (line && c.measureText(line + p).width > w) { out.push(line); line = ""; }
      while (c.measureText(p).width > w) { var k = p.length; while (c.measureText(p.slice(0, k)).width > w) k--; out.push(p.slice(0, k)); p = p.slice(k); }
      line += p;
    });
    if (line) out.push(line);
    return out;
  }
  function draw(r, photo) {
    var W = 1080, H = 1620, cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.width = W; cv.height = H;
    var s = scoresOf(r.a), sh = kindOf(s) === "shallow", T = sh ? SHALLOW : TYPES[r.rank[0]];
    var F = function (n) { c.font = '700 ' + n + 'px "Mincho","Hiragino Mincho ProN","Yu Mincho",serif'; };
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0a1534"); g.addColorStop(1, "#050b1e"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (photo) {
      var ph = 525, k = Math.max(W / photo.width, ph / photo.height);
      c.save(); c.beginPath(); c.rect(0, 0, W, ph); c.clip();
      c.drawImage(photo, (W - photo.width * k) / 2, (ph - photo.height * k) / 2, photo.width * k, photo.height * k); c.restore();
      g = c.createLinearGradient(0, 200, 0, ph + 1); g.addColorStop(0, "rgba(9,18,46,0)"); g.addColorStop(1, "#09122e"); c.fillStyle = g; c.fillRect(0, 200, W, ph - 198);
    }
    var gold = function (y, h) { var q = c.createLinearGradient(0, y - h, 0, y); q.addColorStop(0, "#fff3cf"); q.addColorStop(.5, "#e8c581"); q.addColorStop(1, "#d9b066"); return q; };
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.fillStyle = "#e3e2ea"; F(32); c.fillText(sh ? "6つの封印を視て" : "いちばん強い封印", W / 2, 508);
    F(80); c.fillStyle = gold(602, 80); c.fillText(T.name, W / 2, 602);
    F(36); c.fillStyle = "#f6efe0"; c.fillText(T.catch, W / 2, 666);
    // 六角形
    var cx = W / 2, cy = 972, R = 165;
    var path = function (f) { c.beginPath(); IDS.forEach(function (t, i) { var p = pt(i, f(t), cx, cy); c[i ? "lineTo" : "moveTo"](p[0], p[1]); }); c.closePath(); };
    path(function () { return R; }); c.fillStyle = "#0f1e49"; c.fill();
    [1, 2, 3, 4, 5].forEach(function (n) { path(function () { return R * n / 5; }); c.strokeStyle = n === 5 ? "rgba(232,197,129,.7)" : "rgba(232,197,129,.25)"; c.lineWidth = 2; c.stroke(); });
    path(rad(R)(s)); c.fillStyle = "rgba(232,197,129,.42)"; c.fill(); c.strokeStyle = "#e8c581"; c.lineWidth = 5; c.lineJoin = "round"; c.stroke();
    IDS.forEach(function (t, i) {
      var l = pt(i, R + 30, cx, cy), mid = i === 0 || i === 3, x = mid ? cx : l[0], y = i === 0 ? l[1] - 38 : i === 3 ? l[1] + 32 : l[1];
      c.textAlign = mid ? "center" : i < 3 ? "left" : "right";
      F(32); c.fillStyle = !sh && t === r.rank[0] ? "#f8e7bd" : "#f6efe0"; c.fillText(TYPES[t].short, x, y);
      F(26); c.fillStyle = "#c9cbdb"; c.fillText(LEVELS[level(s[t])].w, x, y + 36);
    });
    c.textAlign = "center";
    // 下の3行
    var y = 1330, row = function (a, b) {
      F(28); c.fillStyle = "#c9cbdb"; c.fillText(a, W / 2, y);
      F(38); c.fillStyle = "#f8e7bd"; wrap(c, b, W - 150).forEach(function (x) { y += 50; c.fillText(x, W / 2, y); });
      y += 62;
    };
    c.strokeStyle = "rgba(232,197,129,.4)"; c.lineWidth = 2; c.beginPath(); c.moveTo(90, 1274); c.lineTo(W - 90, 1274); c.stroke();
    if (!sh) row("2番目の封印と、最初に使う鍵", TYPES[r.rank[1]].name + "／" + KEYS[T.key]);
    else row("最初に使う鍵", KEYS.uke);
    row(T.wordWhen + "、自分に言う言葉", "「" + T.word + "」");
    F(26); c.fillStyle = "#c9cbdb"; c.fillText("億女式・金運の封印 詳細診断　" + dateStr(r.d), W / 2, H - 46);
    return cv;
  }
  var shotName = "", lastFocus = null;
  function openShot(r, btn) {
    btn.disabled = true; btn.textContent = "画像を作っています";
    var sh = kindOf(scoresOf(r.a)) === "shallow";
    var fonts = document.fonts && document.fonts.load ? document.fonts.load('700 40px "Mincho"', "封印").catch(function () {}) : null;
    Promise.all([img("img/" + (sh ? "lounge" : "type" + r.rank[0]) + ".jpg"), fonts]).then(function (x) {
      var url;
      try { url = draw(r, x[0]).toDataURL("image/jpeg", .92); }
      catch (e) { url = draw(r, null).toDataURL("image/jpeg", .92); } // ファイルを直接開いた時は写真なしで作る
      var d = new Date(r.d); shotName = "金運の封印_" + d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2) + ".jpg";
      $("shot").src = url; $("sheet").hidden = false; document.body.style.overflow = "hidden";
      lastFocus = btn; $("dl").focus({ preventScroll: true });
    }).catch(function () { alert("画像を作れませんでした。画面の写し（スクリーンショット）で残してください。"); })
      .then(function () { btn.disabled = false; btn.textContent = "結果を画像で保存する"; });
  }
  function blobOf(url) { var b = atob(url.split(",")[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: "image/jpeg" }); }
  $("dl").onclick = function () {
    var b = blobOf($("shot").src), f = null, touch = window.matchMedia("(pointer:coarse)").matches;
    try { f = new File([b], shotName, { type: "image/jpeg" }); } catch (e) {}
    // スマホは端末の保存画面（「画像を保存」）を開く。無ければファイルとして保存
    if (touch && f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
    var a = document.createElement("a"), u = URL.createObjectURL(b);
    a.href = u; a.download = shotName; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
  };
  function closeShot() { $("sheet").hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus({ preventScroll: true }); }
  $("closesheet").onclick = closeShot;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("sheet").hidden) closeShot(); });

  $("start").onclick = function () { ans = {}; pos = 0; rank = []; drop(K_DRAFT); ask(); };
  document.querySelectorAll("#intro .lede,#intro .hero-text .fine").forEach(applyPhrase);
  intro();
})();
