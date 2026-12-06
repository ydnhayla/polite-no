/* 거절의 품격 — 생성 엔진 (100% 브라우저에서 동작, 서버 전송 없음) */
(function () {
  "use strict";
  var D = window.REFUSE_DATA;
  if (!D) return;

  var state = {
    recipient: "boss",
    situation: "overtime",
    tone: "firm",
    channel: "kakao",
    hon: "",
    sender: "",
    cardIndex: 0,
    messages: []
  };

  var CASUAL = { friend: true, family: true };
  var touched = false;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function find(list, key) { for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i]; return list[0]; }

  /* ── 문장 조립 ───────────────────────────────── */
  function buildMessages() {
    var r = find(D.recipients, state.recipient);
    var s = find(D.situations, state.situation);
    var tone = state.tone;
    var hon = (state.hon || r.honorific).trim() || r.honorific;
    var casual = !!CASUAL[r.key];
    var io = state.channel === "kakao" ? r.kakao[tone] : r.mail[tone];
    var greet = io[0].replace(/\{h\}/g, hon);
    var close = io[1].replace(/\{h\}/g, hon);
    var subject = s.subject[tone];
    var out = [];

    for (var i = 0; i < 3; i++) {
      var v = s.variants[tone][i];
      var core = casual ? v[2] : v[1];
      var body;
      if (state.channel === "kakao") {
        body = greet + "\n\n" + core + "\n\n" + close;
      } else {
        body = subject + "\n\n" + greet + "\n\n" + core + "\n\n" + close;
        if (casual) {
          if (state.sender.trim()) body += "\n\n— " + state.sender.trim();
        } else {
          body += state.sender.trim() ? "\n\n감사합니다.\n" + state.sender.trim() + " 드림" : "\n\n감사합니다.";
        }
      }
      out.push({ label: v[0], subject: subject, text: body, core: core });
    }
    return out;
  }

  /* ── 선택 UI ─────────────────────────────────── */
  function buildChips(host, items, key, current, labelFn, subFn) {
    host.innerHTML = "";
    host.setAttribute("role", "radiogroup");
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "radio");
      b.setAttribute("data-key", it.key);
      b.setAttribute("aria-checked", it.key === current ? "true" : "false");
      var main = document.createElement("span");
      main.textContent = labelFn(it);
      b.appendChild(main);
      if (subFn) {
        var sm = document.createElement("small");
        sm.textContent = subFn(it);
        b.appendChild(sm);
      }
      b.addEventListener("click", function () { select(key, it.key); });
      host.appendChild(b);
    });
  }

  function select(key, value) {
    if (key === "recipient" && value !== state.recipient) {
      state.hon = "";
      var inp = $("#honorific");
      if (inp) { inp.value = ""; inp.placeholder = find(D.recipients, value).honorific; }
    }
    state[key] = value;
    touched = true;
    syncChips();
    if (key === "channel") syncChannelNote();
    if (state.messages.length) renderResults(false);
  }

  function syncChips() {
    [["#recips", "recipient"], ["#situations", "situation"], ["#tones", "tone"], ["#channels", "channel"]].forEach(function (p) {
      var host = $(p[0]);
      if (!host) return;
      $all(".chip", host).forEach(function (b) {
        b.setAttribute("aria-checked", b.getAttribute("data-key") === state[p[1]] ? "true" : "false");
      });
    });
  }

  function syncChannelNote() {
    var n = $("#channel-note");
    if (n) n.textContent = state.channel === "kakao"
      ? "카톡·문자용 — 인사와 마무리만 붙은 짧은 형식"
      : "이메일용 — 제목·인사말·서명이 붙은 형식";
  }

  /* ── 결과 렌더 ───────────────────────────────── */
  function renderResults(scroll) {
    state.messages = buildMessages();
    var grid = $("#results-grid");
    if (!grid) return;
    grid.innerHTML = "";
    var r = find(D.recipients, state.recipient);
    var s = find(D.situations, state.situation);
    var tn = find(D.tones, state.tone);
    $("#results-title").textContent = r.name + " · " + s.name;
    $("#results-summary").textContent = tn.name + " · " + (state.channel === "kakao" ? "카톡·문자" : "이메일") + " 기준";

    state.messages.forEach(function (m, i) {
      var card = document.createElement("article");
      card.className = "msg-card";
      card.style.animationDelay = (i * 60) + "ms";

      var top = document.createElement("div");
      top.className = "card-top";
      var badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "안 " + (i + 1);
      var kind = document.createElement("span");
      kind.className = "kind";
      kind.textContent = m.label;
      top.appendChild(badge);
      top.appendChild(kind);

      var h3 = document.createElement("h3");
      h3.textContent = state.channel === "kakao" ? "바로 보낼 수 있는 문장" : "메일 본문";

      var bubble = document.createElement("div");
      bubble.className = "bubble";
      if (state.channel === "email") {
        var subj = document.createElement("span");
        subj.className = "subject";
        subj.textContent = "제목 · " + m.subject;
        bubble.appendChild(subj);
      }
      bubble.appendChild(document.createTextNode(m.text));

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.innerHTML = iconCopy() + "<span>복사하기</span>";
      btn.addEventListener("click", function () { copyText(m.text, btn); });

      card.appendChild(top);
      card.appendChild(h3);
      card.appendChild(bubble);
      card.appendChild(btn);
      grid.appendChild(card);
    });

    // 팁
    var tipHost = $("#tip-list");
    if (tipHost) {
      tipHost.innerHTML = "";
      s.tips.concat(r.etiquette).slice(0, 4).forEach(function (t, i) {
        var li = document.createElement("li");
        var n = document.createElement("span");
        n.className = "n";
        n.textContent = String(i + 1);
        var body = document.createElement("div");
        if (Array.isArray(t)) {
          var st = document.createElement("strong");
          st.textContent = t[0] + " — ";
          body.appendChild(st);
          body.appendChild(document.createTextNode(t[1]));
        } else {
          body.textContent = t;
        }
        li.appendChild(n);
        li.appendChild(body);
        tipHost.appendChild(li);
      });
    }
    $("#tip-title").textContent = s.name + " — 거절할 때 이렇게 말하세요";

    // 전체 복사 버튼
    var all = $("#copy-all");
    if (all) {
      all.onclick = function () {
        var text = state.messages.map(function (m, i) {
          return "[" + (i + 1) + "] " + m.label + "\n" + m.text;
        }).join("\n\n──────────\n\n");
        copyText(text, all, "3가지 모두 복사했어요");
      };
    }

    renderShare();
    drawCard();
    if (touched) writeUrl();
    if (scroll) {
      var el = $("#results");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function iconCopy() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
  }

  /* ── 복사 ────────────────────────────────────── */
  function copyText(text, btn, doneMsg) {
    function done() {
      toast(doneMsg || "복사했어요. 붙여넣기만 하면 됩니다.");
      if (btn) {
        var label = btn.querySelector("span");
        if (label) {
          var old = label.textContent;
          btn.classList.add("is-done");
          label.textContent = "복사됨";
          setTimeout(function () {
            btn.classList.remove("is-done");
            label.textContent = old;
          }, 1600);
        }
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else {
      legacyCopy(text, done);
    }
  }

  function legacyCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast("복사가 막혔어요. 문장을 길게 눌러 선택해 주세요."); }
    document.body.removeChild(ta);
  }

  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ── 최신 URL 반영 ───────────────────────────── */
  function writeUrl() {
    if (!history.replaceState) return;
    var q = "?r=" + state.recipient + "&s=" + state.situation + "&t=" + state.tone + "&c=" + state.channel;
    history.replaceState(null, "", location.pathname + q + "#tool");
  }

  /* ── 공유 카드 ───────────────────────────────── */
  function renderShare() {
    var host = $("#card-tabs");
    if (!host) return;
    host.innerHTML = "";
    state.messages.forEach(function (m, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", i === state.cardIndex ? "true" : "false");
      b.textContent = (i + 1) + "번 문장";
      b.addEventListener("click", function () {
        state.cardIndex = i;
        $all(".chip", host).forEach(function (x, j) { x.setAttribute("aria-checked", j === i ? "true" : "false"); });
        drawCard();
      });
      host.appendChild(b);
    });
  }

  function wrapText(ctx, text, maxWidth, maxLines) {
    var lines = [], line = "";
    var paras = text.split("\n");
    for (var p = 0; p < paras.length; p++) {
      if (paras[p] === "") { lines.push(""); continue; }
      var words = paras[p].split(" ");
      for (var w = 0; w < words.length; w++) {
        var test = line ? line + " " + words[w] : words[w];
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = words[w];
        } else {
          line = test;
        }
      }
      if (line) { lines.push(line); line = ""; }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/.{2}$/, "…");
    }
    return lines;
  }

  function drawCard() {
    var canvas = $("#card-canvas");
    if (!canvas || !state.messages.length) return;
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var msg = state.messages[state.cardIndex] || state.messages[0];
    var r = find(D.recipients, state.recipient);
    var s = find(D.situations, state.situation);
    var tn = find(D.tones, state.tone);

    // 배경
    ctx.fillStyle = "#fffdfb";
    ctx.fillRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "rgba(79,60,201,0.10)");
    g.addColorStop(.55, "rgba(79,60,201,0.02)");
    g.addColorStop(1, "rgba(217,85,58,0.09)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 상단 브랜드
    ctx.fillStyle = "#4f3cc9";
    roundRect(ctx, 72, 76, 56, 56, 16); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "700 34px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("거", 72 + 28, 76 + 30);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#1d1a24";
    ctx.font = "800 38px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText("거절의 품격", 148, 118);
    ctx.fillStyle = "#6d6775";
    ctx.font = "500 24px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText("정중한 거절 멘트", 148, 150);

    // 구분선
    ctx.strokeStyle = "rgba(29,26,36,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(72, 176); ctx.lineTo(W - 72, 176); ctx.stroke();

    // 라벨
    ctx.fillStyle = "#4f3cc9";
    ctx.font = "700 30px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText(r.name + " · " + s.name, 72, 234);
    ctx.fillStyle = "#6d6775";
    ctx.font = "500 24px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText(tn.name + " · " + (state.channel === "kakao" ? "카톡·문자" : "이메일"), 72, 272);

    // 본문 카드
    var boxX = 72, boxY = 316, boxW = W - 144;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    roundRect(ctx, boxX, boxY, boxW, 880, 36); ctx.fill();
    ctx.strokeStyle = "rgba(29,26,36,0.10)";
    ctx.lineWidth = 2; ctx.stroke();

    var text = msg.text;
    if (state.channel === "email") text = msg.core; // 카드에는 핵심 문장만
    var fontSize = 42, lineHeight = 1.62, lines;
    ctx.fillStyle = "#2c2733";
    ctx.textAlign = "left";
    for (;;) {
      ctx.font = "600 " + fontSize + "px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
      lines = wrapText(ctx, text, boxW - 108, 14);
      if (lines.length * fontSize * lineHeight <= 760 || fontSize <= 30) break;
      fontSize -= 2;
    }
    var startY = boxY + Math.max(100, (880 - lines.length * fontSize * lineHeight) / 2 + fontSize * 0.86);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], boxX + 54, startY + i * fontSize * lineHeight);
    }

    // 하단
    ctx.fillStyle = "#4f3cc9";
    ctx.font = "700 26px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText("polite-no.github.io", 72, 1272);
    ctx.fillStyle = "#6d6775";
    ctx.font = "500 23px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("상대 · 상황 · 톤만 고르면 3초", W - 72, 1272);
    ctx.textAlign = "left";
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function downloadCard() {
    var canvas = $("#card-canvas");
    if (!canvas) return;
    try {
      var a = document.createElement("a");
      a.download = "거절멘트_" + state.situation + "_" + state.tone + ".png";
      a.href = canvas.toDataURL("image/png");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast("이미지로 저장했어요. 스레드·카톡에 올려 보세요.");
    } catch (e) {
      toast("이미지 저장이 막혔어요. 화면을 길게 눌러 저장해 주세요.");
    }
  }

  function shareCard() {
    if (!state.messages.length) return;
    var m = state.messages[state.cardIndex];
    var url = location.origin + location.pathname + "?r=" + state.recipient + "&s=" + state.situation +
      "&t=" + state.tone + "&c=" + state.channel + "#tool";
    var payload = m.text + "\n\n— 거절의 품격\n" + url;
    if (!navigator.share) {
      copyText(payload, null, "공유 문구를 복사했어요. 스레드·카톡에 붙여넣으세요.");
      return;
    }
    var canvas = $("#card-canvas");
    try {
      canvas.toBlob(function (blob) {
        var nav = navigator;
        try {
          var file = new File([blob], "거절멘트.png", { type: "image/png" });
          if (nav.canShare && nav.canShare({ files: [file] })) {
            nav.share({ files: [file], text: m.text, url: url }).catch(function () { fallbackCopy(); });
            return;
          }
        } catch (e) { /* 파일 공유 미지원 — 글자 공유로 */ }
        nav.share({ title: "거절의 품격", text: payload, url: url }).catch(function () { fallbackCopy(); });
      }, "image/png");
      function fallbackCopy() {
        copyText(payload, null, "공유가 막혀 문구를 복사했어요. 붙여넣기 해 주세요.");
      }
    } catch (e) {
      copyText(payload, null, "공유 문구를 복사했어요. 스레드·카톡에 붙여넣으세요.");
    }
  }

  function copyCardText() {
    if (!state.messages.length) return;
    var m = state.messages[state.cardIndex];
    var r = find(D.recipients, state.recipient);
    var s = find(D.situations, state.situation);
    var text = "[" + r.name + " · " + s.name + "]\n\n" + m.text +
      "\n\n— 거절의 품격, 상황별 정중한 거절 멘트\n" + D.site.url;
    copyText(text, null, "카드 문구를 복사했어요.");
  }

  /* ── 초기화 ─────────────────────────────────── */
  function init() {
    var params = new URLSearchParams(location.search);
    if (params.get("r") && find(D.recipients, params.get("r")).key === params.get("r")) state.recipient = params.get("r");
    if (params.get("s") && find(D.situations, params.get("s")).key === params.get("s")) state.situation = params.get("s");
    if (params.get("t") && find(D.tones, params.get("t")).key === params.get("t")) state.tone = params.get("t");
    if (params.get("c") && (params.get("c") === "kakao" || params.get("c") === "email")) state.channel = params.get("c");

    buildChips($("#recips"), D.recipients, "recipient", state.recipient,
      function (it) { return it.name; }, function (it) { return it.honorific; });
    buildChips($("#situations"), D.situations, "situation", state.situation,
      function (it) { return it.name; });
    buildChips($("#tones"), D.tones, "tone", state.tone,
      function (it) { return it.name; }, function (it) { return it.short; });
    buildChips($("#channels"), D.channels, "channel", state.channel,
      function (it) { return it.name; });

    var hon = $("#honorific");
    if (hon) {
      hon.placeholder = find(D.recipients, state.recipient).honorific;
      hon.addEventListener("input", function () { state.hon = hon.value; if (state.messages.length) renderResults(false); });
    }
    var sender = $("#sender");
    if (sender) sender.addEventListener("input", function () { state.sender = sender.value; if (state.messages.length) renderResults(false); });

    var go = $("#generate");
    if (go) go.addEventListener("click", function () { touched = true; renderResults(true); });

    var save = $("#save-card");
    if (save) save.addEventListener("click", downloadCard);
    var cpy = $("#copy-card");
    if (cpy) cpy.addEventListener("click", copyCardText);
    var shareBtn = $("#share-card");
    if (shareBtn) shareBtn.addEventListener("click", shareCard);

    syncChannelNote();

    renderResults(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
