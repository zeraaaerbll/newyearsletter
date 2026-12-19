(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const state = { name: "", msg: "", color: null, mode: "send" };

  /* ---------- Sayfa geçişi ---------- */
  function go(id) {
    document.querySelectorAll(".page").forEach((p) => {
      const on = p.id === id;
      p.classList.toggle("active", on);
      p.setAttribute("aria-hidden", on ? "false" : "true");
    });
    if (id === "name") setTimeout(() => $("#nameInput").focus({ preventScroll: true }), 350);
    if (id === "message") setTimeout(() => $("#msgInput").focus({ preventScroll: true }), 350);
    if (id === "envelope") requestAnimationFrame(fitPaper);
  }

  // Tüm sayfayı "ekrana dokun" gibi kullanılanlar
  function tappable(el, fn) {
    el.addEventListener("click", fn);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
    });
  }

  /* ---------- Link (veri URL'nin #hash kısmında taşınır, sunucu gerekmez) ---------- */
  const enc = (o) => {
    const bytes = new TextEncoder().encode(JSON.stringify(o));
    let s = ""; bytes.forEach((b) => (s += String.fromCharCode(b)));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const dec = (str) => {
    str = str.replace(/-/g, "+").replace(/_/g, "/");
    while (str.length % 4) str += "=";
    const bin = atob(str);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  };
  const makeLink = () =>
    location.origin + location.pathname + location.search +
    "#l=" + enc({ n: state.name, t: state.msg, c: state.color });

  function readLink() {
    const m = location.hash.match(/^#l=(.+)$/);
    if (!m) return false;
    try {
      const d = dec(m[1]);
      if (!d || typeof d.t !== "string" || (d.c !== "green" && d.c !== "red")) return false;
      state.name = String(d.n || "").slice(0, 24);
      state.msg = d.t.slice(0, 280);
      state.color = d.c;
      state.mode = "recv";
      return true;
    } catch (e) { return false; }
  }

  /* ---------- Zarfın üstündeki kağıda yazıyı sığdır ---------- */
  function fitPaper() {
    const card = $("#envCard"), box = $("#paperText"), pm = $("#pm"), ps = $("#ps");
    pm.textContent = state.msg;
    ps.textContent = state.name ? "— " + state.name : "";
    const cw = card.clientWidth;
    let lo = cw * 0.013, hi = cw * 0.05;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      box.style.fontSize = mid + "px";
      if (box.firstElementChild.scrollHeight > box.clientHeight + 1) hi = mid; else lo = mid;
    }
    box.style.fontSize = lo + "px";
  }
  window.addEventListener("resize", () => { if ($("#envelope").classList.contains("active")) fitPaper(); });

  /* ---------- Gönderen akışı ---------- */
  tappable($("#welcome"), () => go("name"));

  const nameInput = $("#nameInput"), msgInput = $("#msgInput");
  nameInput.addEventListener("input", () => ($("#nameNext").disabled = !nameInput.value.trim()));
  msgInput.addEventListener("input", () => ($("#msgNext").disabled = !msgInput.value.trim()));

  $("#nameForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!nameInput.value.trim()) return;
    state.name = nameInput.value.trim();
    go("message");
  });
  $("#msgForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!msgInput.value.trim()) return;
    state.msg = msgInput.value.trim();
    go("choose");
  });

  document.querySelectorAll(".pick").forEach((b) =>
    b.addEventListener("click", () => {
      state.color = b.dataset.color;
      showEnvelope("send");
    })
  );

  function showEnvelope(mode) {
    state.mode = mode;
    const card = $("#envCard");
    card.classList.remove("green", "red");
    card.classList.add(state.color);
    $("#envHint").textContent = mode === "send" ? "tap to screen to send" : "tap to screen to read";
    go("envelope");
  }

  tappable($("#envelope"), () => {
    if (state.mode === "send") { go("sent"); }
    else openLetter();
  });

  /* ---------- Paylaş ---------- */
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2400);
  }
  $("#shareBtn").addEventListener("click", async (e) => {
    const url = makeLink();
    const btn = e.currentTarget;
    try {
      if (navigator.share) {
        await navigator.share({ title: "A New Year Letter", text: (state.name || "Someone") + " has a letter for you ♡", url });
        btn.classList.add("done"); return;
      }
    } catch (err) { if (err && err.name === "AbortError") return; }
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied ♡");
    } catch (err) {
      window.prompt("Copy this link and send it to your friend:", url);
    }
    btn.classList.add("done");
  });
  $("#againBtn").addEventListener("click", () => resetAll());

  /* ---------- Alıcı akışı ---------- */
  tappable($("#incoming"), () => showEnvelope("recv"));

  const letterWrap = $("#letterWrap");
  function openLetter() {
    $("#lMsg").textContent = state.msg;
    $("#lSig").textContent = state.name ? "— " + state.name : "";
    letterWrap.hidden = false;
    letterWrap.classList.remove("show"); void letterWrap.offsetWidth; letterWrap.classList.add("show");
    letterWrap.focus();
  }
  tappable(letterWrap, () => { letterWrap.hidden = true; go("note"); });

  tappable($("#note"), () => resetAll());

  /* ---------- Başa dön ---------- */
  function resetAll() {
    state.name = ""; state.msg = ""; state.color = null; state.mode = "send";
    nameInput.value = ""; msgInput.value = "";
    $("#nameNext").disabled = true; $("#msgNext").disabled = true;
    $("#shareBtn").classList.remove("done");
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    go("welcome");
  }

  /* ---------- Başlangıç ---------- */
  if (readLink()) {
    $("#fromName").textContent = state.name;
    go("incoming");
  } else {
    go("welcome");
  }
})();
