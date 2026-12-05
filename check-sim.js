const sl = document.getElementById("sl");
const rad = document.getElementById("rad");
const gap = document.getElementById("gap");
const cv = document.getElementById("cv");
const cx = cv.getContext("2d");
const cvBase = document.getElementById("cv-base");
const cxBase = cvBase ? cvBase.getContext("2d") : null;

function preset(mode) {
  if (mode === "assisted") {
    sl.value = 100;
    rad.value = 45;
    gap.value = 2;
  } else {
    sl.value = 22;
    rad.value = 28;
    gap.value = 30;
  }
  draw();
}

function renderTrace(ctx, width, height, cqi, rAmp, bAmp, isGood) {
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(30, 58, 95, 0.55)";
  ctx.lineWidth = 1;
  for (let gx = 60; gx < width; gx += 60) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, height); ctx.stroke();
  }
  const bX = Math.round(width * 0.12);
  const bW = Math.round(width * 0.11);
  ctx.fillStyle = "rgba(245,158,11,0.16)";
  ctx.fillRect(bX, 10, bW, height - 20);
  const tX = Math.round(width * 0.56);
  const tW = Math.round(width * 0.14);
  ctx.fillStyle = "rgba(0,212,255,0.14)";
  ctx.fillRect(tX, 10, tW, height - 20);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "11px sans-serif";
  ctx.fillText("Boundary (3.8 us)", bX + 3, 24);
  ctx.fillText("Target Gate (16.0 us)", tX + 3, 24);

  const mid = Math.round(height / 2);
  ctx.strokeStyle = "#1E3A5F";
  ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(width, mid); ctx.stroke();

  ctx.strokeStyle = isGood ? "#00D4FF" : "#F59E0B";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x < width; x++) {
    const t = (x / width) * 25;
    const ring = 1 + (1 - cqi) * 1.9;
    const y = rAmp * Math.exp(-Math.pow((t - 3.8) / (0.45 * ring), 2)) + bAmp * Math.exp(-Math.pow((t - 16) / 0.85, 2));
    const py = mid - y * Math.sin(2 * Math.PI * 1.7 * t) * 7.8;
    if (x) { ctx.lineTo(x, py); } else { ctx.moveTo(x, py); }
  }
  ctx.stroke();
}

function draw() {
  const q = sl.value / 100;
  const R = Number(rad.value);
  const g = Number(gap.value);

  const curvPenalty = Math.max(0, (90 - R) / 60) * 0.32 * (1 - 0.75 * q);
  const gapPenalty = (g / 40) * 0.48 * (1 - 0.45 * q);
  const cqi = Math.max(0.05, Math.min(0.98, 0.88 * q + 0.12 - curvPenalty - gapPenalty));
  const r = Number((10.2 * (1 - 0.82 * cqi)).toFixed(2));
  const b = Number((1.85 + 2.55 * cqi).toFixed(2));
  const zEff = Number((0.42 + 1.08 * cqi).toFixed(2));
  const pass = cqi >= 0.65;

  const baseCurvLoss = Math.max(0, (130 - R) / 118) * 0.58;
  const baseGapLoss = (g / 40) * 0.35;
  const baseCqi = Math.max(0.06, Math.min(0.72, 0.68 - baseCurvLoss - baseGapLoss));
  const baseR = Number((10.6 * (1 - 0.78 * baseCqi)).toFixed(2));
  const baseB = Number((1.10 + 1.95 * baseCqi).toFixed(2));
  const basePass = baseCqi >= 0.65;

  document.getElementById("sl-v").textContent = (q * 6).toFixed(1) + " mm";
  const regime = R <= 18 ? "Pediatric / Digit" : R <= 30 ? "Carotid / Wrist" : R <= 50 ? "Forearm / Thyroid" : R <= 75 ? "Breast / Shoulder" : R <= 100 ? "Calf / Thigh" : R <= 125 ? "Subcostal / Flank" : R <= 145 ? "Adult Abdomen" : "Near-Planar Chest";
  document.getElementById("rad-v").textContent = R + " mm (" + regime + ")";
  document.getElementById("gap-v").textContent = g + " \u03bcm";
  document.getElementById("z-val").textContent = zEff.toFixed(2) + " MRayl";

  if (document.getElementById("base-v1")) {
    document.getElementById("base-v1").textContent = baseR.toFixed(2) + " kPa";
    document.getElementById("base-v2").textContent = baseB.toFixed(2) + " kPa";
    const baseCqiEl = document.getElementById("base-cqi");
    baseCqiEl.textContent = baseCqi.toFixed(2);
    baseCqiEl.style.color = basePass ? "#38BDF8" : "#FBBF24";
    const baseSt = document.getElementById("base-status");
    baseSt.textContent = basePass ? "MARGINAL" : "AIR-GAP DRIFT";
    baseSt.className = basePass ? "badge-ok" : "badge-warn";
  }

  document.getElementById("v1").textContent = r.toFixed(2) + " kPa";
  document.getElementById("v2").textContent = b.toFixed(2) + " kPa";
  const cqiEl = document.getElementById("cqi-val");
  cqiEl.textContent = cqi.toFixed(2);
  cqiEl.style.color = pass ? "#38BDF8" : "#FBBF24";

  const el = document.getElementById("v3");
  el.textContent = pass ? "ACCEPTED" : "REJECTED";
  el.className = pass ? "badge-ok" : "badge-warn";

  if (document.getElementById("gate-banner")) {
    const gb = document.getElementById("gate-banner");
    gb.textContent = pass ? "LOCKED \u00b7 VALID" : "GATED \u00b7 RE-FIT";
    gb.className = "kpi-val " + (pass ? "pass" : "fail");
    const suppDb = (20 * Math.log10(Math.max(0.05, r / Math.max(0.1, baseR)))).toFixed(1);
    const snrGain = (20 * Math.log10(Math.max(0.1, b / Math.max(0.1, baseB)))).toFixed(1);
    document.getElementById("supp-val").textContent = (Number(suppDb) <= 0 ? "" : "+") + suppDb + " dB";
    document.getElementById("snr-gain").textContent = (Number(snrGain) >= 0 ? "+" : "") + snrGain + " dB";
  }

  const cvPct = Number((1.4 + 8.8 * (1 - cqi)).toFixed(1));
  const rescans = Number((1.0 + 1.8 * (1 - cqi)).toFixed(1));
  const saved = Math.max(0, Number(((2.4 - rescans) * 8.2).toFixed(1)));
  document.getElementById("cv-pct").textContent = cvPct.toFixed(1) + "%";
  document.getElementById("re-scans").textContent = rescans.toFixed(1) + "x" + (pass ? " (Single Pass)" : " (Retry Drift)");
  document.getElementById("time-saved").textContent = "+" + saved.toFixed(1) + " hrs";

  if (cxBase) renderTrace(cxBase, cvBase.width, cvBase.height, baseCqi, baseR, baseB, basePass);
  renderTrace(cx, cv.width, cv.height, cqi, r, b, pass);
}

function audit(n, txt) {
  const rows = txt.trim().split(/\r?\n/).slice(1);
  let m = 0, b = 0;
  for (const l of rows) {
    const p = l.split(",");
    const t = Number(p[0]);
    const a = Math.abs(Number(p[1]));
    if (t >= 2 && t <= 6) m = Math.max(m, a);
    if (t >= 14 && t <= 18) b = Math.max(b, a);
  }
  const rat = m ? b / m : 0;
  const cqi = Math.min(0.98, rat / (rat + 0.8));
  const verdict = cqi >= 0.65 ? "PASS (Valid coupling - Frame gated)" : "REJECT (Interfacial Air-Gap Signature)";
  document.getElementById("out").innerHTML = "File: <b>" + n + "</b> | Bulk/Boundary Ratio: <b>" + rat.toFixed(2) + "</b> | CQI: <b>" + cqi.toFixed(2) + "</b> | Verdict: <b>" + verdict + "</b>";
}

function demo(g) {
  const r = g ? 1.8 : 10.2;
  const b = g ? 4.27 : 1.05;
  audit(g ? "E001_sim_assisted.csv" : "E001_sim_unassisted.csv", "t,p\n3.8," + r + "\n16.0," + b);
}

document.getElementById("fi").onchange = function (e) {
  const f = e.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = function (ev) { audit(f.name, ev.target.result); };
  rd.readAsText(f);
};

draw();