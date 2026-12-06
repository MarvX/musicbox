<script>
/* =========================================================
   MUSIC BOX V11 — AURORA STAGE MOTION ENGINE
   Paste before </body>. It does not replace your audio logic.
   ========================================================= */
(() => {
  if (window.__MUSICBOX_AURORA_STAGE__) return;
  window.__MUSICBOX_AURORA_STAGE__ = true;

  const root = document.documentElement;
  const body = document.body;

  root.classList.add("aurora-ready");
  body.classList.add("musicbox-v11");

  const prefersReduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ambient visual layer ---------- */

  const bg = document.createElement("div");
  bg.className = "aurora-bg";
  bg.setAttribute("aria-hidden", "true");
  bg.innerHTML = `
    <canvas id="auroraViz"></canvas>
    <div class="aurora-orb one"></div>
    <div class="aurora-orb two"></div>
    <div class="aurora-orb three"></div>
  `;
  document.body.prepend(bg);

  const canvas = bg.querySelector("#auroraViz");
  const ctx2d = canvas.getContext("2d", { alpha: true });

  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let tick = 0;
  let currentLevel = 0;

  function resizeCanvas(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive:true });

  /* ---------- Safe audio analyser ---------- */

  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let sourceMap = new WeakMap();
  let activeAudio = null;
  let analyserReady = false;

  function getAudios(){
    return Array.from(document.querySelectorAll("audio"));
  }

  function findActiveAudio(){
    const audios = getAudios();
    return audios.find(a => !a.paused && !a.ended && a.readyState > 1) ||
           audios.find(a => !a.paused && !a.ended) ||
           null;
  }

  function createAnalyserFor(audio){
    if (!audio || prefersReduced) return false;

    try{
      if (!audioCtx){
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        audioCtx = new AC();
      }

      if (audioCtx.state === "suspended"){
        audioCtx.resume().catch(() => {});
      }

      if (!analyser){
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = .82;
        freqData = new Uint8Array(analyser.frequencyBinCount);
      }

      let source = sourceMap.get(audio);

      if (!source){
        source = audioCtx.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        sourceMap.set(audio, source);
      }

      activeAudio = audio;
      analyserReady = true;
      return true;
    }catch(err){
      analyserReady = false;
      return false;
    }
  }

  function bindAudioEvents(){
    getAudios().forEach(audio => {
      if (audio.__auroraBound) return;
      audio.__auroraBound = true;

      audio.addEventListener("play", () => {
        body.classList.add("is-playing");
        createAnalyserFor(audio);
      }, { passive:true });

      audio.addEventListener("pause", () => {
        setTimeout(() => {
          if (!findActiveAudio()) body.classList.remove("is-playing");
        }, 80);
      }, { passive:true });

      audio.addEventListener("ended", () => {
        setTimeout(() => {
          if (!findActiveAudio()) body.classList.remove("is-playing");
        }, 80);
      }, { passive:true });
    });
  }

  bindAudioEvents();

  document.addEventListener("pointerdown", () => {
    const playing = findActiveAudio();
    if (playing) createAnalyserFor(playing);
  }, { passive:true });

  /* ---------- Canvas draw ---------- */

  function drawAurora(){
    tick += 0.008;

    const playing = findActiveAudio();
    if (playing && playing !== activeAudio) createAnalyserFor(playing);

    let level = 0;
    let bins = null;

    if (analyserReady && analyser && freqData && activeAudio){
      try{
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        const lowEnd = Math.min(36, freqData.length);
        for (let i = 0; i < lowEnd; i++) sum += freqData[i];
        level = Math.min(1, sum / (lowEnd * 255));
        bins = freqData;
      }catch(err){
        level = 0;
      }
    }else{
      level = body.classList.contains("is-playing")
        ? .22 + Math.sin(tick * 2.6) * .08
        : .08 + Math.sin(tick * 1.2) * .025;
    }

    currentLevel += (level - currentLevel) * .08;
    root.style.setProperty("--level", currentLevel.toFixed(3));
    root.style.setProperty("--pulse", (Math.sin(tick * 8) * .5 + .5).toFixed(3));

    ctx2d.clearRect(0, 0, w, h);

    const cx = w * .5;
    const cy = h * .48;
    const baseRadius = Math.min(w, h) * (.18 + currentLevel * .05);

    const grad = ctx2d.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .62);
    grad.addColorStop(0, `rgba(124,247,212,${0.13 + currentLevel * .12})`);
    grad.addColorStop(.34, `rgba(143,92,255,${0.10 + currentLevel * .10})`);
    grad.addColorStop(.68, `rgba(255,79,216,${0.045 + currentLevel * .07})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");

    ctx2d.fillStyle = grad;
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, Math.max(w, h) * .65, 0, Math.PI * 2);
    ctx2d.fill();

    const bars = 72;
    const centerY = h * .56;

    ctx2d.save();
    ctx2d.globalCompositeOperation = "screen";

    for (let i = 0; i < bars; i++){
      const p = i / (bars - 1);
      const bin = bins ? bins[Math.floor(p * (bins.length - 1))] / 255 : 0;
      const wave = Math.sin(tick * 3 + p * Math.PI * 4) * .5 + .5;
      const amp = bins ? bin : wave * currentLevel;
      const x = p * w;
      const barH = 18 + amp * (h * .20);
      const y = centerY + Math.sin(p * Math.PI * 2 + tick * 2) * 18;

      const hueShift = p < .5 ? "124,247,212" : "143,92,255";
      ctx2d.fillStyle = `rgba(${hueShift},${0.04 + amp * .22})`;
      roundRect(ctx2d, x - 2, y - barH / 2, 4, barH, 6);
      ctx2d.fill();
    }

    ctx2d.restore();

    ctx2d.save();
    ctx2d.translate(cx, cy);
    ctx2d.rotate(tick * .16);

    for (let ring = 0; ring < 3; ring++){
      const radius = baseRadius + ring * 52 + Math.sin(tick * 2 + ring) * 10;
      ctx2d.beginPath();

      for (let i = 0; i <= 180; i++){
        const a = (i / 180) * Math.PI * 2;
        const bin = bins ? bins[(i * 3 + ring * 11) % bins.length] / 255 : 0;
        const n = Math.sin(a * (3 + ring) + tick * (2 + ring)) * 9;
        const r = radius + n + bin * 40 * (ring + 1) * .26;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r * .58;
        if (i === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      }

      ctx2d.closePath();
      ctx2d.strokeStyle = ring === 0
        ? `rgba(124,247,212,${.10 + currentLevel * .20})`
        : ring === 1
          ? `rgba(143,92,255,${.09 + currentLevel * .16})`
          : `rgba(255,79,216,${.065 + currentLevel * .13})`;
      ctx2d.lineWidth = 1.2 + currentLevel * 1.8;
      ctx2d.stroke();
    }

    ctx2d.restore();

    if (!prefersReduced) requestAnimationFrame(drawAurora);
  }

  function roundRect(ctx, x, y, width, height, radius){
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  if (!prefersReduced) drawAurora();

  /* ---------- Motion polish ---------- */

  function seedEntrance(){
    const selectors = [
      ".card",
      ".item",
      ".lrow",
      ".sug",
      ".drop",
      ".player",
      ".saved-list > *",
      ".lib-list > *"
    ];

    const nodes = document.querySelectorAll(selectors.join(","));
    nodes.forEach((el, i) => {
      if (el.__fxSeeded) return;
      el.__fxSeeded = true;
      el.classList.add("fx-enter");
      el.style.setProperty("--delay", Math.min(i * 22, 220) + "ms");
    });
  }

  seedEntrance();

  const observer = new MutationObserver(() => {
    bindAudioEvents();
    seedEntrance();
    updatePlayingState();
  });

  observer.observe(document.body, {
    childList:true,
    subtree:true
  });

  function updatePlayingState(){
    if (findActiveAudio()) body.classList.add("is-playing");
    else body.classList.remove("is-playing");
  }

  setInterval(updatePlayingState, 1300);

  /* ---------- Pointer glow + ripple ---------- */

  document.addEventListener("pointermove", e => {
    const target = e.target.closest("button,.card,.lrow,.item,.drop,.sug");
    if (!target) return;

    const rect = target.getBoundingClientRect();
    target.style.setProperty("--mx", ((e.clientX - rect.left) / rect.width * 100).toFixed(1) + "%");
    target.style.setProperty("--my", ((e.clientY - rect.top) / rect.height * 100).toFixed(1) + "%");
  }, { passive:true });

  document.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled || prefersReduced) return;

    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "mb-ripple";
    ripple.style.left = (e.clientX - rect.left) + "px";
    ripple.style.top = (e.clientY - rect.top) + "px";

    btn.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once:true });
  });

  /* ---------- Better keyboard focus visibility ---------- */

  document.addEventListener("keydown", e => {
    if (e.key === "Tab") body.classList.add("keyboard-user");
  });

  document.addEventListener("pointerdown", () => {
    body.classList.remove("keyboard-user");
  }, { passive:true });

  /* ---------- Make title reflect redesign ---------- */

  if (document.title && /MUSIC BOX/i.test(document.title)){
    document.title = "MUSIC BOX — V11 Aurora Stage";
  }

  /* ---------- Tiny boot toast ---------- */

  setTimeout(() => {
    const existingToast = document.querySelector(".toast");
    if (!existingToast) return;

    const oldText = existingToast.textContent;
    existingToast.textContent = "MUSIC BOX V11 · Aurora Stage فعال شد";
    existingToast.classList.add("on");

    setTimeout(() => {
      existingToast.classList.remove("on");
      if (oldText) existingToast.textContent = oldText;
    }, 1900);
  }, 650);
})();
</script>
