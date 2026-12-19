(() => {
  const STORE = "moodmeter.v1";
  const CAPS = ["#f2c230", "#3d7be0", "#d9d2c3", "#e2574c", "#45a35a", "#9a6bd8"];
  const MAX_IN_CELL = 4;

  const $ = (s) => document.querySelector(s);
  const board = $("#board"), drawer = $("#drawer"), drawerList = $("#drawerList");

  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  // ---------- 저장 ----------
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && Array.isArray(s.students)) return { autoReset: true, placements: {}, date: todayKey(), ...s };
    } catch (_) {}
    return { students: [], date: todayKey(), placements: {}, autoReset: true };
  }
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));
  let state = load();

  function checkDate() {
    if (state.date === todayKey()) return;
    if (state.autoReset) state.placements = {};
    state.date = todayKey();
    save();
    renderMags();
  }

  // ---------- 판 그리기 ----------
  const cells = EMOTIONS.map((e, i) => {
    const el = document.createElement("div");
    el.className = "cell";
    el.dataset.idx = i;
    el.style.setProperty("--bg", e.bg);
    el.style.setProperty("--fg", e.fg);
    el.style.gridColumn = e.c + 1 + (e.c >= 5 ? 1 : 0);
    el.style.gridRow = e.r + 1 + (e.r >= 5 ? 1 : 0);
    el.innerHTML = `<div class="label"><b>${e.ko}</b><small>${e.en}</small></div><div class="mags"></div>`;
    board.appendChild(el);
    return el;
  });

  const studentById = (id) => state.students.find((s) => s.id === id);
  const capOf = (id) => CAPS[Math.max(0, state.students.findIndex((s) => s.id === id)) % CAPS.length];

  function magEl(s) {
    const m = document.createElement("div");
    m.className = "mag";
    m.dataset.id = s.id;
    m.textContent = s.name;
    m.style.setProperty("--cap", capOf(s.id));
    if (sel === s.id) m.classList.add("selected");
    return m;
  }

  function renderMags(landedId) {
    const byCell = new Map();
    const waiting = [];
    for (const s of state.students) {
      const idx = state.placements[s.id];
      if (idx === undefined) waiting.push(s);
      else (byCell.get(idx) || byCell.set(idx, []).get(idx)).push(s);
    }

    cells.forEach((cell, i) => {
      const list = byCell.get(i) || [];
      const box = cell.querySelector(".mags");
      box.replaceChildren();
      cell.classList.toggle("has-mags", list.length > 0);
      const shown = list.length > MAX_IN_CELL ? list.slice(0, MAX_IN_CELL - 1) : list;
      for (const s of shown) {
        const m = magEl(s);
        if (s.id === landedId) m.classList.add("landed");
        box.appendChild(m);
      }
      if (list.length > shown.length) {
        const more = document.createElement("button");
        more.className = "mag more";
        more.dataset.more = i;
        more.textContent = `+${list.length - shown.length}`;
        box.appendChild(more);
      }
    });

    drawerList.replaceChildren();
    if (!state.students.length) {
      drawerList.innerHTML = `<p class="drawer-empty">아직 명단이 없어요.<br>오른쪽 아래 <b>톱니바퀴를 길게 눌러</b> 학생 이름을 넣어 주세요.</p>`;
    } else if (!waiting.length) {
      drawerList.innerHTML = `<p class="drawer-empty">모두 붙였어요! 🎉<br>친구들의 마음을 살펴보고 안부를 물어볼까요?</p>`;
    } else {
      waiting.forEach((s) => drawerList.appendChild(magEl(s)));
    }

    const total = state.students.length, done = total - waiting.length;
    $("#count").innerHTML = total ? `<b>${done}</b> / ${total}명` : "";
    $("#left").textContent = total ? `${waiting.length}명` : "";

    document.body.classList.toggle("picking", !!sel);
    document.body.classList.toggle("returning", !!sel && state.placements[sel] !== undefined);
  }

  function renderDate() {
    $("#today").textContent = new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
  }

  // ---------- 붙이기 / 빼기 ----------
  let sel = null;

  function place(id, idx) {
    const s = studentById(id);
    if (!s) return;
    state.placements[id] = idx;
    sel = null;
    save();
    renderMags(id);
    const cell = cells[idx];
    cell.classList.remove("pop");
    void cell.offsetWidth;
    cell.classList.add("pop");
    const e = EMOTIONS[idx];
    toast(`${s.name}, 오늘은 <i style="background:${e.bg};color:${e.fg}">${e.ko}</i> 마음이구나`);
  }

  function unplace(id) {
    delete state.placements[id];
    sel = null;
    save();
    renderMags();
  }

  function select(id) {
    sel = sel === id ? null : id;
    renderMags();
  }

  let toastTimer;
  function toast(html) {
    const t = $("#toast");
    t.innerHTML = html;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  // ---------- 끌기 + 누르기 ----------
  let drag = null;

  function targetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const cell = el.closest(".cell");
    if (cell) return { type: "cell", el: cell, idx: +cell.dataset.idx };
    const dr = el.closest(".drawer");
    if (dr) return { type: "drawer", el: dr };
    return null;
  }

  function setHover(t) {
    document.querySelectorAll(".drop-target").forEach((n) => n.classList.remove("drop-target"));
    if (t) t.el.classList.add("drop-target");
  }

  document.addEventListener("pointerdown", (e) => {
    const m = e.target.closest(".mag[data-id]");
    if (!m) return;
    if (drag) endDrag({ pointerId: drag.pid }, true); // 놓친 손떼기 정리
    e.preventDefault();
    drag = { id: m.dataset.id, el: m, x: e.clientX, y: e.clientY, pid: e.pointerId, moved: false, ghost: null, fromModal: !!m.closest(".modal") };
  });

  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pid || drag.fromModal) return;
    if (e.pointerType === "mouse" && e.buttons === 0) { endDrag(e, false); return; }
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
      drag.moved = true;
      sel = drag.id;
      document.body.classList.toggle("returning", state.placements[drag.id] !== undefined);
      document.body.classList.add("picking");
      const g = drag.el.cloneNode(true);
      g.classList.remove("selected", "landed");
      g.classList.add("drag-ghost");
      document.body.appendChild(g);
      drag.ghost = g;
      drag.el.classList.add("lifting");
    }
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
    setHover(targetAt(e.clientX, e.clientY));
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    document.querySelectorAll(".drag-ghost").forEach((g) => g.remove());
    d.el.classList.remove("lifting");
    setHover(null);

    if (d.fromModal) {
      if (!cancelled) { closeModals(); sel = d.id; renderMags(); }
      return;
    }
    if (!d.moved) {
      if (!cancelled) select(d.id);
      return;
    }
    const t = cancelled ? null : targetAt(e.clientX, e.clientY);
    if (t && t.type === "cell") place(d.id, t.idx);
    else if (t && t.type === "drawer" && state.placements[d.id] !== undefined) unplace(d.id);
    else { sel = null; renderMags(); }
  }
  document.addEventListener("pointerup", (e) => endDrag(e, false));
  document.addEventListener("pointercancel", (e) => endDrag(e, true));

  // 이름을 고른 뒤 칸이나 서랍을 누르기
  document.addEventListener("click", (e) => {
    if (e.target.closest(".modal")) return;
    const more = e.target.closest("[data-more]");
    if (more) { openCell(+more.dataset.more); return; }
    if (e.target.closest(".mag") || e.target.closest(".gear")) return;
    if (!sel) return;
    const cell = e.target.closest(".cell");
    if (cell) { place(sel, +cell.dataset.idx); return; }
    if (e.target.closest(".drawer") && state.placements[sel] !== undefined) { unplace(sel); return; }
    sel = null;
    renderMags();
  });

  // ---------- 칸 전체 보기 ----------
  function openCell(idx) {
    const e = EMOTIONS[idx];
    $("#cellTitle").innerHTML = `<span style="background:${e.bg};color:${e.fg};padding:2px 12px;border-radius:8px">${e.ko}</span> 친구들`;
    const box = $("#cellNames");
    box.replaceChildren();
    state.students.filter((s) => state.placements[s.id] === idx).forEach((s) => box.appendChild(magEl(s)));
    $("#cellModal").hidden = false;
  }

  function closeModals() {
    document.querySelectorAll(".modal").forEach((m) => (m.hidden = true));
  }
  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) closeModals();
    });
  });

  // ---------- 선생님 설정 (톱니 길게 누르기) ----------
  const gear = $("#gear");
  let holdTimer = null;
  const stopHold = () => { clearTimeout(holdTimer); holdTimer = null; gear.classList.remove("holding"); };
  gear.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    gear.classList.add("holding");
    holdTimer = setTimeout(() => { stopHold(); openSettings(); }, 800);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => gear.addEventListener(ev, stopHold));
  gear.addEventListener("contextmenu", (e) => e.preventDefault());

  function openSettings() {
    sel = null;
    renderMags();
    $("#roster").value = state.students.map((s) => s.name).join("\n");
    $("#autoReset").checked = state.autoReset;
    $("#settings").hidden = false;
  }

  $("#makeNums").addEventListener("click", () => {
    const n = Math.min(60, Math.max(1, parseInt($("#numCount").value, 10) || 0));
    $("#roster").value = Array.from({ length: n }, (_, i) => `${i + 1}번`).join("\n");
  });

  $("#saveRoster").addEventListener("click", () => {
    const names = $("#roster").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const pool = [...state.students];
    const students = names.map((name, i) => {
      const k = pool.findIndex((s) => s.name === name);
      if (k >= 0) return pool.splice(k, 1)[0];
      return { id: Date.now().toString(36) + "-" + i, name };
    });
    const keep = new Set(students.map((s) => s.id));
    for (const id of Object.keys(state.placements)) if (!keep.has(id)) delete state.placements[id];
    state.students = students;
    state.autoReset = $("#autoReset").checked;
    save();
    closeModals();
    renderMags();
  });

  $("#clearToday").addEventListener("click", () => {
    if (!confirm("오늘 붙인 이름을 모두 서랍으로 되돌릴까요?")) return;
    state.placements = {};
    save();
    closeModals();
    renderMags();
  });

  $("#fullscreen").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
    closeModals();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeModals(); sel = null; renderMags(); }
  });

  // ---------- 시작 ----------
  checkDate();
  renderDate();
  renderMags();
  setInterval(() => { checkDate(); renderDate(); }, 60 * 1000);
})();
