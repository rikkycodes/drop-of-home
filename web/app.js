import {overview,controls as installControls} from "./controls.js";
import {guide,initGuide} from "./guide.js";
import { groups, places, banks, distance } from "./engine.js";
const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
const report = await api("benchmarks");
let state = {},
  query = { area: 0, group: 2, units: 2, radius: 25 },
  bank = 0,
  data,
  version = 0,
  timer;
installControls(api,modal,()=>state.user);
const pages = {
  find: "Find blood",
  requests: "Dashboard",
  inventory: "Inventory",
  insights: "Model lab",
  guide: "Ask AI",
};
const areaNames = places.map((p) => p[0]);
const icon = (d, size = 19) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const pin = icon(
  "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  16,
);
const hospital = icon("M2 21h20M5 21V4h14v17M9 21v-6h6v6M12 7v5M9.5 9.5h5", 26);
const btn = (act, title, cls = "") =>
  `<button type="button" class="${cls}" data-act="${act}">${title}</button>`;
const select = (label, name, values, selected) =>
  `<label>${label}<select name="${name}">${values.map((v, i) => `<option value="${i}" ${i === selected ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
const pill = (text, cls = "") => `<span class="pill ${cls}">${text}</span>`;
const title = (name, sub) =>
  `<div class="heading row"><div><h2>${name}</h2><p>${sub}</p></div>${pill("Simulation")}</div>`;
function notify(msg) {
  clearTimeout(timer);
  $("#notice").textContent = msg;
  timer = setTimeout(() => ($("#notice").textContent = ""), 3500);
}
function modal(name, html) {
  $("#modal").innerHTML =
    `<div class="row"><h2 id="modal-title">${name}</h2>${btn("dismiss", "Close", "text")}</div><div class="stack">${html}</div>`;
  dialog.showModal();
}
const heart = icon(
  "M20 5a5 5 0 0 0-7 0l-1 1-1-1a5 5 0 1 0-7 8l8 8 8-8a5 5 0 0 0 0-8Z",
  17,
);
const lens = icon("M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6");
let sortBy = "distance",
  selected = null,
  requestFilter = "All";
function searchForm() {
  return `<form class="panel search" id="search">
<label class="location">Location<div>${pin}<select aria-label="Location" name="area">${areaNames.map((n, i) => `<option value="${i}" ${i === query.area ? "selected" : ""}>${n}</option>`).join("")}</select></div></label>
<fieldset><legend>Blood group</legend><div class="types">${groups.map((g, i) => `<label><input type="radio" name="group" value="${i}" ${query.group === i ? "checked" : ""}><span>${g}</span></label>`).join("")}</div></fieldset>
<div class="step"><label for="units">Units needed</label><div>${btn("less", "−")}<input id="units" type="number" min="1" max="20" value="${query.units}" name="units" required>${btn("more", "+")}</div></div>
<button type="submit" class="red">${lens}Search blood</button>
<div class="geobar row">${btn("gps", pin + " Use my location", "text")}<span id="gps-note">Only your selected area is shared.</span>
<div class="radii"><b>Radius</b>${[5, 10, 25, 50].map((n) => `<label><input type="radio" name="radius" value="${n}" ${n === query.radius ? "checked" : ""}><span>${n} km</span></label>`).join("")}</div></div></form>`;
}
function schematic() {
  const coords = [
    [67, 43],
    [87, 49],
    [43, 83],
    [34, 63],
    [13, 38],
    [70, 14],
  ];
  const current =
    data.matches.find((x) => x.bank === selected) ?? data.matches[0];
  if (!current) return "";
  return `<section class="mapbox"><div class="map" aria-label="Schematic map of matching blood banks"><span>Kolkata · Illustrative map</span>
 ${coords.map(([x, y], i) => `<div class="point" style="left:${x}%;top:${y}%"><button aria-label="View ${banks[i]}" data-act="locate:${i}" ${data.matches.some((m) => m.bank === i) ? "" : "disabled"} class="${i === current.bank ? "current" : ""}">${icon("M12 6v12M6 12h12", 20)}</button><small>${areaNames[i]}</small></div>`).join("")}
 </div><div class="row summary"><div><b>${banks[current.bank]}</b><small>${current.km.toFixed(1)} km · ${current.count} units of ${groups[query.group]}</small></div>${btn("book:" + current.bank, "Request →", "text")}</div></section>`;
}
let street = true,
  leaflet,
  viewKey = "",
  view;
function mapView() {
  if (!data.matches.length) return "";
  const current =
    data.matches.find((x) => x.bank === selected) ?? data.matches[0];
  return `<div class="mapColumn"><div class="row mapChoice"><b>Demo locations</b>${btn("switchmap", street ? "Use diagram" : "Street map", "text")}</div>${street ? `<section class="mapbox"><div id="streets" aria-label="Street map with simulated locations"></div><div id="tileError" hidden>Map unavailable. Use the diagram or list.</div><div class="row summary"><div><b>${banks[current.bank]}</b><small>${current.km.toFixed(1)} km · ${current.count} units of ${groups[query.group]}</small></div>${btn("book:" + current.bank, "Request →", "text")}</div></section>` : schematic()}</div>`;
}
function mountMap() {
  if (leaflet) {
    view = [leaflet.getCenter(), leaflet.getZoom()];
    leaflet.remove();
    leaflet = null;
  }
  const el = $("#streets");
  if (!el) return;
  if (!window.L) {
    street = false;
    paint();
    return;
  }
  const m = (leaflet = L.map(el, { scrollWheelZoom: false }));
  const origin = places[query.area].slice(1);
  const pts = [origin, ...data.matches.map((b) => [b.lat, b.lon])];
  const key = query.area + "-" + query.radius;
  if (key === viewKey && view) m.setView(...view);
  else m.fitBounds(pts, { padding: [34, 35], maxZoom: 14 });
  viewKey = key;
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  })
    .on("tileerror", () => {
      if (leaflet === m && $("#tileError")) $("#tileError").hidden = false;
    })
    .addTo(m);
  L.circle(origin, {
    radius: query.radius * 1000,
    fillOpacity: 0.025,
    color: "#42708b",
    weight: 1,
  }).addTo(m);
  L.circleMarker(origin, {
    radius: 7,
    color: "white",
    fillColor: "#2169b6",
    fillOpacity: 1,
  })
    .bindTooltip(areaNames[query.area] + " centre")
    .addTo(m);
  for (const x of data.matches) {
    const point = [x.lat, x.lon];
    const marker = L.marker(point, {
      title: banks[x.bank],
      alt: banks[x.bank],
      icon: L.divIcon({
        className: "hospitalPin" + (x.bank === selected ? " focusPin" : ""),
        html: "+",
        iconSize: [30, 30],
      }),
    }).addTo(m);
    marker.bindTooltip(banks[x.bank] + " · " + x.count + " units");
    marker.on("click", () => {
      selected = x.bank;
      paint();
      if (innerWidth < 950) $(".chosen")?.scrollIntoView({ block: "center" });
    });
    if (selected === x.bank) m.panTo(point, { animate: false });
  }
}
function paint() {
  $("#results").innerHTML = bankResults();
  mountMap();
}
function locate() {
  const note = $("#gps-note");
  if (!navigator.geolocation) {
    note.textContent = "Location unavailable. Choose an area.";
    return;
  }
  note.textContent = "Finding nearest area…";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const gps = ["", pos.coords.latitude, pos.coords.longitude];
      const nearest = places
        .map((p, i) => ({ i, km: distance(p, gps) }))
        .sort((a, b) => a.km - b.km)[0];
      if (!note.isConnected) return;
      if (nearest.km > 25) {
        note.textContent = "Outside Kolkata demo. Choose an area manually.";
        return;
      }
      $("#search [name=area]").value = nearest.i;
      note.textContent = "Nearest area selected. Press Search blood.";
    },
    () => {
      note.textContent = "Location unavailable. Choose an area manually.";
    },
    { timeout: 10000 },
  );
}
function bankResults() {
  const rows = [...data.matches];
  if (sortBy === "stock") rows.sort((a, b) => b.count - a.count);
  return `<div class="row heading"><div><h2>Nearby blood banks <span class="count">${rows.length}</span></h2><small>${query.units} unit${query.units === 1 ? "" : "s"} of ${groups[query.group]} within ${query.radius} km of ${areaNames[query.area]} · Simulated stock</small></div>
 <select aria-label="Sort results" id="sort"><option value="distance">Nearest first</option><option value="stock" ${sortBy === "stock" ? "selected" : ""}>Most stock first</option></select></div>
 <div class="banks"><section>${rows.map((x) => `<article class="bankcard ${selected === x.bank ? "chosen" : ""}"><button class="bankname left" data-act="locate:${x.bank}"><span class="icon">${hospital}</span><span>${banks[x.bank]}<small>${pin} ${areaNames[x.bank]} · ${x.km.toFixed(1)} km</small></span></button><div class="row">${pill(x.count + " units available", "green")}${btn("book:" + x.bank, "Request →", "outline")}</div></article>`).join("") || "<article>No matching stock in this radius. Expand your search. Try a donor request below.</article>"}</section>${mapView()}</div>`;
}
function find() {
  return `<section class="hero"><img src="/city.svg" alt=""><div>${pill(pin + " Kolkata, India")}<h1>Find blood.<br><em>Closer to home.</em></h1><p>Explore nearby blood banks and donor matches.</p></div></section>
 ${searchForm()}
 <div class="safety">${icon("M12 3l8 3v6q0 6-8 10-8-4-8-10V6zM12 8v5m0 3v.1", 16)}<span>Demo only. For real emergencies, contact a hospital directly.</span></div>
 <div id="results">${bankResults()}</div>
 <section class="panel donors"><div class="row"><div><h2>Donor network</h2><p>Available ${groups[query.group]} accounts within ${query.radius} km can respond to your request.</p></div>${btn("book:pool", "Create donor request", "red")}</div>
 <p class="line">Matching accounts receive the request. Donors see their own score, and admins can inspect ranked matches. Scores are experimental and do not assess eligibility.</p><a class="text" href="#insights">Explore model results →</a></section>`;
}
function metrics(items) {
  return (
    '<div class="stats">' +
    items
      .map(
        ([label, value]) =>
          `<div class="metric"><small>${label}</small><b class="big">${value}</b></div>`,
      )
      .join("") +
    "</div>"
  );
}
const active = (r) => !["Closed", "Cancelled", "Expired"].includes(r.status);
function roleSummary(u) {
  const requests = state.requests;
  const stock = data.inventory.filter(
    (x) => u.role === "admin" || x.bank === u.bank,
  );
  if (u.role === "hospital" || u.role === "admin")
    return (
      metrics([
        ["Available units", stock.reduce((n, x) => n + x.count, 0)],
        ["Forecast gaps", stock.filter((x) => x.gap > 0).length],
        ["Open requests", requests.filter(active).length],
      ]) +
      `<details class="panel"><summary>Forecast shortfalls by priority</summary>${
        stock
          .filter((x) => x.gap > 0)
          .sort((a, b) => b.gap - a.gap)
          .map(
            (x) =>
              `<div class="row line"><b>${groups[x.i % 8]} · ${banks[x.bank]}</b>${btn("plan:" + x.bank, x.gap + " units short →", "text")}</div>`,
          )
          .join("") || "<p>No forecast gaps.</p>"
      }</details>`
    );
  const count = (status) => requests.filter((x) => x.status === status).length;
  return metrics(
    u.role === "patient"
      ? [
          ["Open requests", requests.filter(active).length],
          [
            "Units reserved",
            requests
              .filter((r) => r.status === "Reserved")
              .reduce((n, r) => n + r.units, 0),
          ],
          ["Donor replies", count("Accepted")],
        ]
      : [
          ["Matching requests", count("Pending")],
          ["Accepted", count("Accepted")],
          ["Closed", count("Closed")],
        ],
  );
}
function dashboard() {
  const u = state.user;
  if (!u)
    return (
      title(
        "Your dashboard",
        "Sign in with a demo account to access requests.",
      ) + btn("register", "Create account", "red")
    );
  const info = {
    patient: "Reserve stock or open a donor request from Find blood.",
    donor: "Available donors can accept open requests for their saved group.",
    hospital: "Manage Lakeview reservations and inventory.",
    admin: "Review requests and activity across all six centres.",
  };
  return (
    title(
      u.role[0].toUpperCase() + u.role.slice(1) + " dashboard",
      info[u.role],
    ) +
    `<section class="panel row"><div><h3>${u.username}</h3><small>${state.profile ? groups[state.profile.group] + " · " + areaNames[state.profile.area] + " · " + (state.profile.available ? "Available" : "Paused") : u.role === "donor" ? "Set up your donor profile to receive matches." : ""}</small></div>
 ${u.role === "donor" ? btn("donor", "Edit donor profile", "red") : u.role === "patient" ? '<a href="#find">Find blood →</a>' : '<a href="#inventory">View inventory →</a>'}
 ${(state.counts || []).map((x) => pill(x.role + " · " + x.total)).join("")}${btn("refresh", "Refresh")}</section><br>` +
    overview(state.overview) + roleSummary(u) +
    '<div class="heading row"><h2>Requests</h2><div class="tabs">' +
    ["All", "Open", "History"]
      .map((t) => btn("filter:" + t, t, requestFilter === t ? "active" : ""))
      .join("") +
    "</div></div>" +
    requests()
  );
}
function controls(r) {
  if (["Cancelled", "Closed", "Expired"].includes(r.status)) return "";
  if (state.user.role === "donor")
    return r.status === "Pending"
      ? btn("reply:" + r.id, "Accept request", "red")
      : "";
  return `<div class="row line">${btn("cancel:" + r.id, "Cancel", "text")}${r.status === "Pending" ? "" : btn("close:" + r.id, "Close request")}</div>`;
}
function requests() {
  return `<div class="grid"><div>${
    state.requests
      .filter(
        (r) =>
          requestFilter === "All" || active(r) === (requestFilter === "Open"),
      )
      .map((r) => {
        return `<article class="stack"><div class="row"><div class="left"><div class="group">${groups[r.group]}</div><div><h3>#${r.id} · ${r.units} units · ${areaNames[r.area]}</h3><small>${r.bank === null ? "Donor network" : banks[r.bank]} · ${new Date(r.created).toLocaleDateString()}</small></div></div>${pill(r.status, ["Closed", "Cancelled", "Expired"].includes(r.status) ? "muted" : "green")}</div>
${r.km != null ? `<small>${r.km.toFixed(1)} km between neighbourhood centres</small>` : ""}
${["Reserved", "Pending"].includes(r.status) && r.expires ? `<small>Expires ${new Date(r.expires).toLocaleString()} · ${r.radius} km radius</small>` : ""}${matchInfo(r)}${controls(r)}</article>`;
      })
      .join("") ||
    '<article class="stack"><h3>No requests yet</h3><p>Try another filter or refresh your dashboard.</p><a href="#find">Find blood →</a></article>'
  }</div><section class="panel"><h3>Activity log</h3>${
    state.events
      .slice(0, 12)
      .map(
        (e) =>
          `<div class="line">${state.counts ? "User #" + e.actor + " · " : ""}${e.message}<small>${new Date(e.time).toLocaleString()}</small></div>`,
      )
      .join("") || "<p>Account activity will appear here.</p>"
  }</section></div>`;
}
function inventory() {
  return (
    title(
      "Inventory planner",
      "Compare current stock with seven-day demand from simulated histories. Scores are experimental.",
    ) +
    `<div class="tabs">${areaNames.map((n, i) => btn("bank:" + i, n, i === bank ? "active" : "")).join("")}</div><h3 class="heading">${banks[bank]} · Weekly demand</h3><div class="cards">${data.inventory
      .filter((x) => x.bank === bank)
      .map((x) => {
        const values = [...x.weeks, x.demand];
        return `<section class="panel"><div class="row"><div class="group">${groups[x.i % 8]}</div>${pill(x.gap ? x.gap + " unit shortfall" : "Covered", x.gap ? "" : "green")}</div><div class="chart">${values.map((v) => `<div style="height:${(100 * v) / Math.max(1, ...values)}%">${v}</div>`).join("")}</div><small>Four simulated weeks · forecast in pink</small><div class="row line"><b>Shortage risk</b>${pill(percent(x.risk), x.risk >= 0.5 ? "" : "muted")}</div>${btn("simulate:" + x.i, "Test stock & expiry →", "text")}<div class="row line"><b>${x.count} in stock</b>${state.user?.role === "admin" || state.user?.bank === bank ? btn("restock:" + x.i, "+ Add stock", "text") : ""}</div></section>`;
      })
      .join("")}</div>`
  );
}
const percent = (x) => (100 * x).toFixed(1) + "%";
function scoreCard(m) {
  const labels = ["Distance", "Reply history", "Profile age"];
  const raw = [
    m.inputs[0].toFixed(1) + " km",
    percent(m.inputs[1]),
    Math.round(m.inputs[2]) + " days",
  ];
  const max = Math.max(0.01, ...m.effects.map(Math.abs));
  return `<div class="attribution"><div class="row"><div><small>Response score · synthetic model</small><strong class="big">${percent(m.score)}</strong></div>${pill(m.observations ? m.observations + " prior outcomes" : "No history · neutral prior", "muted")}</div>
 ${m.effects.map((value, i) => `<div class="factor"><b>${labels[i]}<small>${raw[i]}</small></b><div class="track"><i style="left:${value > 0 ? 50 : 50 + (48 * value) / max}%;width:${(48 * Math.abs(value)) / max}%;background:${value < 0 ? "#d71c42" : "#118371"}"></i></div><b>${value > 0 ? "+" : ""}${value.toFixed(2)}</b></div>`).join("")}
 <small>TreeSHAP contributions in log-odds. Add each value to the baseline (${m.base.toFixed(2)}) before applying the logistic function. Profile age counts days since the last profile edit. Reply history includes smoothing.</small></div>`;
}
function matchInfo(r) {
  if (r.estimate)
    return `<details class="line"><summary>Why this match? · ${percent(r.estimate.score)}</summary>${scoreCard(r.estimate)}</details>`;
  if (r.candidates !== undefined)
    return pill(r.candidates + " available donor accounts", "muted");
  if (r.ranked)
    return `<details class="line"><summary>Ranked donor accounts · top ${r.ranked.length}</summary><p>All matching donors are notified. Scores only sort the list.</p>${r.ranked.map((x, i) => `<details class="line"><summary>${i + 1}. Account #${x.account} · ${percent(x.score)}</summary>${scoreCard(x)}</details>`).join("")}</details>`;
  return "";
}
function scenario(slot) {
  const x = state.plans[slot];
  modal(
    "Stock simulator",
    `<p>${banks[x.bank]} · ${groups[slot % 8]} · seven days</p><p>Test hypothetical quantities against synthetic demand. These changes do not edit inventory.</p>
 <form id="scenario" class="stack"><input type="hidden" name="slot" value="${slot}">
 <label>Available units<input name="stock" type="number" min="0" max="999" required value="${x.count}"></label>
 <label>Units expiring at week’s end<input name="due" type="number" min="0" max="999" required value="0"></label>
 <button class="red full">Estimate risk</button></form><div id="outcome" aria-live="polite"></div>`,
  );
}
const tasks = {
  uci: "Repeat donation",
  response: "Donor response",
  demand: "Demand",
  shortage: "Shortage",
  expiry: "Expiry",
};
const method = {
  uci: "748 donor records from Hsin-Chu, Taiwan. Predicting donation in March 2007. Five validation folds keep identical feature profiles together. This benchmark is separate from app scoring.",
  response:
    "4,000 simulated opportunities from 1,000 held-out donors. XGBoost sorts eligible account matches. Everyone matching the area, group and availability rules receives the same notice.",
  demand:
    "576 simulated weekly holdouts across 48 centre and group combinations. Each forecast uses only the four preceding weeks. Lower error is better.",
  shortage:
    "576 simulated weekly holdouts. The event is demand exceeding available stock over seven days.",
  expiry:
    "576 simulated weekly holdouts. The event is at least one expiring unit left unused. Assumes expiring units are issued first, all expire at week’s end and no replenishment occurs.",
};
let task = "uci";
function compare() {
  const rows = Object.entries(report[task]);
  const columns =
    task === "demand"
      ? { mae: "MAE", rmse: "RMSE" }
      : { auc: "ROC-AUC", f1: "F1", ap: "Avg. precision", brier: "Brier" };
  const metric = task === "demand" ? "mae" : "auc";
  const scale =
    metric === "auc" ? 1 : Math.max(...rows.map(([, x]) => x.mae)) * 1.12;
  return `<div class="row"><h3>${tasks[task]}</h3>${pill(task === "uci" ? "UCI · public data" : "Synthetic holdout", task === "uci" ? "green" : "muted")}</div>
 <p>${method[task]}</p><div class="compare">${rows.map(([name, o]) => `<div><span>${name}</span><progress max="${scale}" value="${o[metric]}"></progress><b>${o[metric].toFixed(3)}</b></div>`).join("")}</div>
 <div class="scroll"><table><thead><tr><th>Model</th>${Object.values(columns)
   .map((c) => "<th>" + c + "</th>")
   .join("")}</tr></thead><tbody>${rows
   .map(
     ([n, o]) =>
       `<tr><td>${n}</td>${Object.keys(columns)
         .map((k) => "<td>" + (o[k]?.toFixed(3) ?? "—") + "</td>")
         .join("")}</tr>`,
   )
   .join("")}</tbody></table></div>
 <small>${task === "demand" ? "Bars show mean absolute error in units." : "Bars show ROC-AUC. F1 uses a 0.5 threshold. Lower Brier scores are better. A dash indicates no probability estimate."}</small>
 ${task === "uci" ? '<p><a href="https://doi.org/10.24432/C5GS39">I. Yeh · UCI Blood Transfusion Service Center (2008) ↗</a> · CC BY 4.0</p>' : ""}`;
}
function insights() {
  return (
    title(
      "Model lab",
      "Compare held-out results and explore what changes a score.",
    ) +
    `<div class="tabs heading">${Object.entries(tasks)
      .map(([k, n]) => btn("task:" + k, n, task === k ? "active" : ""))
      .join("")}</div>
 <div class="labgrid"><section id="report" class="panel">${compare()}</section>
 <section class="panel"><h3>Explore a donor score</h3><p>Simulated inputs · no account changes</p>
 <form id="trial" class="stack"><div class="inputgrid">${[
   ["km", "Distance (km)", 4, 18],
   ["days", "Days since edit", 7, 90],
   ["accepted", "Prior acceptances", 3, 100],
   ["missed", "Expired matches", 2, 100],
 ]
   .map(
     ([k, label, val, max]) =>
       `<label>${label}<input type="number" min="0" step="${k === "km" ? 0.1 : 1}" max="${max}" name="${k}" value="${val}" required></label>`,
   )
   .join(
     "",
   )}</div><button class="red full">Explain score</button></form><div id="trialresult" aria-live="polite"><small>Adjust the inputs to see which factors raise or lower the XGBoost score.</small></div></section></div>`
  );
}
async function prediction(form, fields) {
  const target = $(form === "trial" ? "#trialresult" : "#outcome");
  target.textContent = "Calculating…";
  try {
    const result = await api(form === "trial" ? "explain" : "scenario", fields);
    target.innerHTML =
      form === "trial"
        ? scoreCard(result)
        : `<div class="row line"><b>Shortage risk</b>${pill(percent(result.shortage))}</div><div class="row line"><b>Unused expiry risk</b>${pill(percent(result.expiry))}</div><small>Assumes units expiring at week’s end are used first. No deliveries during the week. Synthetic model only.</small>`;
  } catch (error) {
    target.textContent = error.message;
  }
}
async function render(scroll = false, live = false) {
  const v = live ? version : ++version;
  const page = Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : "find";
  window.lastPage="#"+page;
  const links = Object.entries(pages)

    .map(
      ([k, n]) =>
        `<a href="#${k}" class="${page === k ? "active" : ""}">${n}</a>`,
    )
    .join("");
  try {
    const snapshot = await api(
      "state?area=" + query.area + "&radius=" + query.radius,
    );
    if (live && !state.stock) return;
    if (live && JSON.stringify(snapshot) === JSON.stringify(state)) return;
    if (live && (busy || dialog.open)) return;
    if (v !== version) return;
    state = snapshot;
    $("nav").innerHTML = links;
    const volunteer = $("#volunteer");
    volunteer.dataset.act = state.user ? "updates" : "volunteer";
    volunteer.innerHTML = state.user
      ? icon("M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 20q2 2 4 0", 17) +
        " Activity" +
        (state.notices?.filter((n) => !n.seen).length
          ? " (" + state.notices.filter((n) => !n.seen).length + ")"
          : "")
      : heart + " Become a donor";
    $("#join").textContent = state.user ? "Account" : "Sign in";
    data = { inventory: state.plans };
    data.matches = state.nearby
      .map((x) => ({ ...x, count: state.stock[x.bank * 8 + query.group] }))
      .filter((x) => x.count >= query.units);
    if (live && page === "find" && $("#results")) {
      paint();
      return;
    }
    if (live && ["insights","guide"].includes(page)) return;
    $("#main").innerHTML = { find, requests: dashboard, inventory, insights, guide }[
      page
    ]();
    mountMap();
    if(page==="guide") initGuide(api);
    if (scroll) $("#results")?.scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    if (live) return;
    $("#main").textContent =
      "Could not load data. Check the API and click Refresh data.";
  }
}
async function api(path, body) {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Demo": "1" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const data = await res.json();
  if (!res.ok)
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : "Check your inputs and try again.",
    );
  return data;
}
function auth(register = false, volunteer = false) {
  const heading = register ? "Create account" : "Sign in";
  modal(
    heading,
    `<p>Use fictional details only. No email or contact information required.</p>
 <form id="${register ? "register" : "login"}" class="stack">
 <label>Username<input required pattern="[a-z0-9_]{3,32}" placeholder="Lowercase letters, digits or _" name="username" autocomplete="username"></label>
 <label>Password<input type="password" name="password" minlength="10" maxlength="128" required autocomplete="${register ? "new" : "current"}-password" placeholder="At least 10 characters"></label>
 ${register ? '<label>Account type<select name="role"><option value="patient">Patient</option><option value="donor">Donor</option></select></label>' : ""}
 <button class="red full">${heading}</button></form>
 ${btn(register ? "account" : "register", register ? "Already registered? Sign in" : "Create account", "text")}${register?"":btn("recover","Forgot password?", "text")}`,
  );
  if (volunteer) $("#register [name=role]").value = "donor";
  $("#modal [name=username]").focus();
}
let busy = false;
async function save(path, body = {}, route) {
  if (busy) return;
  busy = true;
  try {
    await api(path, body);
    if (["register", "login", "logout", "requests"].includes(path))
      requestFilter = "All";
    if (route && location.hash !== "#" + route) location.hash = route;
    else await render();
    dialog.close();
    notify(path === "logout" ? "Signed out" : "Saved");
  } catch (e) {
    if (dialog.open) {
      let error = $("#problem");
      if (!error) {
        error = document.createElement("p");
        error.id = "problem";
        $("#modal").append(error);
      }
      error.textContent = e.message;
    } else notify(e.message);
  } finally {
    busy = false;
  }
}
function commit({ type, id, ...body }, route) {
  if (id !== undefined) return save("requests/" + id + "/" + type);
  return save(
    { open: "requests", profile: "profile", adjust: "stock" }[type],
    body,
    route,
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const [type, arg] = b.dataset.act.split(":"),
    id = Number(arg);
  if (type === "task") {
    task = arg;
    $("#report").innerHTML = compare();
    document
      .querySelectorAll('[data-act^="task:"]')
      .forEach((button) => button.classList.toggle("active", button === b));
  }
  if (type === "simulate") scenario(id);
  if (type === "gps") locate();
  if (type === "switchmap") {
    street = !street;
    paint();
  }
  if (type === "read") save("read/" + arg);
  if (type === "updates")
    modal(
      "Activity",
      (state.notices?.length
        ? `<div class="row"><b>Notifications</b>${btn("read:" + state.notices[0].id, "Mark all read", "text")}</div>` +
          state.notices
            .map(
              (n) =>
                `<div class="line">${n.seen ? "" : pill("New")} ${n.message}<small>${new Date(n.created).toLocaleString()}</small></div>`,
            )
            .join("")
        : "<p>No notifications yet.</p>") +
        "<h3>Recent activity</h3>" +
        (state.events
          .slice(0, 15)
          .map(
            (e) =>
              `<div class="line"><b>${e.message}</b><small>${new Date(e.time).toLocaleString()}</small></div>`,
          )
          .join("") || "<p>Account activity will appear here.</p>"),
    );
  if (type === "filter") {
    requestFilter = arg;
    render();
  }
  if (type === "volunteer") auth(true, true);
  if (type === "less" || type === "more") {
    const units = $("#units");
    type === "less" ? units.stepDown() : units.stepUp();
  }
  if (type === "locate") {
    selected = id;
    paint();
    const dest =
      b.classList.contains("point") || b.closest(".point")
        ? $(".chosen")
        : $(".mapbox");
    if (dest && innerWidth < 950) dest.scrollIntoView({ block: "center" });
  }
  if (type === "plan") {
    bank = id;
    location.hash = "inventory";
  }
  if (type === "dismiss") dialog.close();
  if (type === "account") {
    if (!state.user) auth();
    else
      modal(
        "Account",
        `<p>${state.user.username} · ${state.user.role}</p>${btn("security","Security")}${btn("logout", "Sign out", "red full")}`,
      );
  }
  if (type === "register") auth(true);
  if (type === "logout") save("logout", {}, "find");
  if (type === "refresh") render();
  if (type === "book" && state.user?.role !== "patient") {
    if (!state.user) auth();
    else notify("Use a patient account to open a request.");
    return;
  }
  if (type === "bank") {
    bank = id;
    render();
  }
  if (type === "donor")
    modal(
      "Donor profile",
      `<p>This profile is saved to your demo account. Use fictional details only.</p><form id="profile" class="stack">${select("Blood group", "group", groups, state.profile?.group ?? query.group)}${select("Area", "area", areaNames, state.profile?.area ?? query.area)}${select("Availability", "available", ["Paused", "Available"], Number(state.profile?.available ?? true))}<button class="red full">Save profile</button></form>`,
    );
  if (type === "book")
    modal(
      "Review request",
      `<p>${groups[query.group]} · ${query.units} units · ${areaNames[query.area]}</p><h3>${arg === "pool" ? "Donor network" : banks[id]}</h3><p>${arg === "pool" ? `Available same-group donors within ${query.radius} km can accept from their dashboard.` : "A reservation reduces simulated stock until cancelled. Closing consumes those units."} Pending requests and reservations expire after 30 minutes. No real requests are sent. Only one open request per area and group is allowed.</p>${btn("confirm:" + arg, "Confirm demo request", "red full")}`,
    );
  if (type === "confirm")
    commit(
      { type: "open", ...query, bank: arg === "pool" ? null : id },
      "requests",
    );
  if (type === "restock")
    modal(
      "Add " + groups[id % 8] + " stock",
      `<p>${banks[bank]} · simulated inventory</p><form id="adjust" class="stack"><input type="hidden" name="index" value="${id}"><label>Units<input type="number" name="quantity" min="1" max="100" required></label><button class="red full">Add units</button></form>`,
    );
  if (["reply", "cancel", "close"].includes(type)) commit({ type, id });
});
document.addEventListener("change", (e) => {
  if (e.target.id === "sort") {
    sortBy = e.target.value;
    paint();
    $("#sort").focus({ preventScroll: true });
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (["login", "register"].includes(e.target.id))
    return save(
      e.target.id,
      Object.fromEntries(new FormData(e.target)),
      "requests",
    );
  const fields = Object.fromEntries(
    [...new FormData(e.target)].map(([k, v]) => [k, Number(v)]),
  );
  if (["trial", "scenario"].includes(e.target.id))
    return prediction(e.target.id, fields);
  if (e.target.id === "search") {
    query = fields;
    selected = null;
    render(true);
  } else if (e.target.id === "profile")
    commit({ type: "profile", ...fields, available: !!fields.available });
  else commit({ type: "adjust", ...fields });
});
window.addEventListener("hashchange", () => {
  if(location.hash==="#main"){history.replaceState(null,"",window.lastPage||"#find");$("#main").focus();return;}
  scrollTo(0, 0);
  render();
});
window.addEventListener("focus", () => {
  if (!dialog.open && !busy && location.hash === "#requests") render();
});
render();

let pendingSync = false,
  timerSync;
function resync() {
  if (busy || dialog.open || document.hidden) {
    pendingSync = true;
    return;
  }
  pendingSync = false;
  clearTimeout(timerSync);
  timerSync = setTimeout(() => render(false, true), 180);
}
function connect() {
  const socket = new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      "/api/live",
  );
  socket.onopen = () => {
    $("#sync").textContent = "● Live updates";
    resync();
  };
  socket.onmessage = (e) => {
    if (e.data === "refresh") resync();
  };
  socket.onclose = () => {
    $("#sync").textContent = "Reconnecting · periodic refresh";
    setTimeout(connect, 4000);
  };
}
dialog.addEventListener("close", () => {
  if (pendingSync) resync();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) resync();
});
setInterval(resync, 30000);
connect();
