import {enrol} from "./enrol.js";
import {openList,isList} from "./relay.js";
import * as net from "./network.js";
const lite = localStorage.dohLite === "yes";
const picture =
  lite || !navigator.onLine
    ? ""
    : '<img src="/donor.webp" alt="" fetchpriority="high">';
function readSearch() {
  const f = $("#search");
  if (!f || !f.checkValidity()) return query;
  return Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, +v]));
}
function remember(q) {
  sessionStorage.dohQuery = JSON.stringify(q);
}
function restore(area) {
  const q = { area, group: 2, units: 2, radius: 25, component: 0 };
  try {
    const v = JSON.parse(sessionStorage.dohQuery);
    if (!v) return q;
    for (const k of Object.keys(q)) if (Number.isInteger(v[k])) q[k] = v[k];
    if (!places[q.area]) q.area = area;
    if (!groups[q.group]) q.group = 2;
    if (!net.products[q.component]) q.component = 0;
    if (q.units < 1 || q.units > 20) q.units = 2;
    if (![5, 10, 25, 50].includes(q.radius)) q.radius = 25;
  } catch {}
  return q;
}
import { translate, lang, t } from "./locale.js";
import { community, setup, share, progress } from "./community.js";
const practice = location.pathname.startsWith("/sandbox");
const { api, listen } = practice
  ? { api: (await import("./demo.js")).simulate, listen: () => {} }
  : await import("./cloud.js");

import { overview, controls as installControls } from "./controls.js";
import { guide, initGuide } from "./guide.js";
import { cities, groups, places, banks, distance } from "./engine.js";
const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
const report = await api("benchmarks");
const start = Number(localStorage.getItem("area"));
const initial = Number.isInteger(start) && places[start] ? start : 0;
const city = () => Math.floor(query.area / 6);
const localArea = (i) => Math.floor(i / 6) === city();
$("#city").innerHTML = cities
  .map((c, i) => `<option value="${i}">${c}</option>`)
  .join("");
$("#city").onchange = (e) => switchArea(+e.target.value * 6);
function switchArea(i) {
  const f = $("#search");
  if (f && f.checkValidity())
    query = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, +v]));
  query.area = i;
  bank = i;
  selected = null;
  remember(query);
  localStorage.setItem("area", i);
  render();
}
let state = {},
  query = restore(initial),
  bank = query.area,
  data,
  version = 0,
  timer;
installControls(api, modal, () => state.user);
const pages = {
  directory: "Find blood",
  find: "Simulator",
  about: "About",
  donate: "Donate",
  camps: "Demo camps",
  guide: "Resources",
  requests: "Dashboard",
  inventory: "Inventory",
  insights: "Model lab",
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
let sortBy = sessionStorage.dohSort === "stock" ? "stock" : "distance",
  selected = null,
  requestFilter = "All";
function searchForm() {
  return `<form class="panel search" id="search">
<label class="location">Location<div>${pin}<select aria-label="Location" name="area">${areaNames.map((n, i) => (!localArea(i) ? "" : `<option value="${i}" ${i === query.area ? "selected" : ""}>${n}</option>`)).join("")}</select></div></label>
<fieldset><legend>Blood group</legend><div class="types">${groups.map((g, i) => `<label><input type="radio" name="group" value="${i}" ${query.group === i ? "checked" : ""}><span>${g}</span></label>`).join("")}</div></fieldset>
<div class="step"><label for="units">Units needed</label><div>${btn("less", "−")}<input id="units" type="number" min="1" max="20" value="${query.units}" name="units" required>${btn("more", "+")}</div></div>
<button type="submit" class="red">${lens}Search blood</button>
<details class="options" ${query.component||query.radius!==25?"open":""}><summary>Component, radius & location tools</summary><div class="geobar row"><label class="component">Component<select name="component">${net.opts(net.products, query.component)}</select></label>${btn("gps", pin + " Use my location", "text")}${"SpeechRecognition" in window || "webkitSpeechRecognition" in window ? net.button("voice", "Voice search", "text") : ""}<span id="gps-note"></span>
<div class="radii"><b>Radius</b>${[5, 10, 25, 50].map((n) => `<label><input type="radio" name="radius" value="${n}" ${n === query.radius ? "checked" : ""}><span>${n} km</span></label>`).join("")}</div></div></details></form>`;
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
  return `<section class="mapbox"><div class="map" aria-label="Schematic map of matching blood banks"><span>${cities[city()]} · Illustrative map</span>
 ${coords
   .map(([x, y], j) => {
     const i = j + 6 * city();
     return `<div class="point" style="left:${x}%;top:${y}%"><button aria-label="View ${banks[i]}" data-act="locate:${i}" ${data.matches.some((m) => m.bank === i) ? "" : "disabled"} class="${i === current.bank ? "current" : ""}">${icon("M12 6v12M6 12h12", 20)}</button><small>${areaNames[i]}</small></div>`;
   })
   .join("")}
 </div><div class="row summary"><div><b>${banks[current.bank]}</b><small>${current.km.toFixed(1)} km · ${current.count} units of ${groups[query.group]}</small></div>${btn("book:" + current.bank, "Request →", "text")}</div></section>`;
}
let street = false,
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
function checkFilters() {
  const form = $("#search");
  if (!form) return;
  const draft = readSearch();
  const changed =
    !form.checkValidity() ||
    Object.keys(query).some((k) => draft[k] !== query[k]);
  for (const selector of ["#results", ".donors"]) {
    const box = $(selector);
    if (box) {
      box.inert = changed;
      box.classList.toggle("stale", changed);
    }
  }
  if ($("#updateSearch")) $("#updateSearch").hidden = !changed;
}
document.addEventListener("input", (e) => {
  if (e.target.closest("#search")) checkFilters();
});
function paint() {
  $("#results").innerHTML = bankResults();
  mountMap();
}
function locate() {
  const note = $("#gps-note");
  note.classList.add("changed");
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
        note.textContent = "Outside demo areas. Choose an area manually.";
        return;
      }
      switchArea(nearest.i);
      note.textContent = "Nearest area selected. Press Search blood.";
    },
    () => {
      note.textContent = "Location unavailable. Choose an area manually.";
    },
    { timeout: 10000 },
  );
}
function bankResults() {
  const rows = data.matches.length ? [...data.matches] : data.all.filter(x=>x.count>0);
  if (sortBy === "stock") rows.sort((a, b) => b.count - a.count);
  return `<div class="row heading"><div><h2>Nearby blood banks <span class="count">${rows.length}</span></h2><small>${query.units} unit${query.units === 1 ? "" : "s"} of ${groups[query.group]} within ${query.radius} km of ${areaNames[query.area]} · Simulated stock</small></div>
 <select aria-label="Sort results" id="sort"><option value="distance">Nearest first</option><option value="stock" ${sortBy === "stock" ? "selected" : ""}>Most stock first</option></select></div>
 <div class="row checked"><b>${net.products[query.component]}</b><small>${state.checked ? t("Simulation checked") + " · " + net.when(state.checked) : "Practice"}</small></div>${net.splitPlan(data.all, query)}
 <div class="banks"><section>${rows.map((x) => `<article class="bankcard ${selected === x.bank ? "chosen" : ""}"><button class="bankname left" data-act="locate:${x.bank}"><span class="icon">${hospital}</span><span>${banks[x.bank]}<small>${pin} ${areaNames[x.bank]} · ${x.km.toFixed(1)} km</small></span></button><div class="row">${pill(x.count + " units available", "green")}${x.count<query.units?btn("partial:"+x.count,"Use "+x.count+" units","outline"):btn("book:" + x.bank, "Request →", "outline")}</div></article>`).join("") || ""}</section>${mapView()}</div>`;
}
function find() {
  return `<div class="simintro"><div><h1>Blood supply simulator</h1><p>Try a search with fictional stock. No real requests are sent.</p></div><a href="#directory">Find a real centre →</a></div>
 ${searchForm()}
 <p id="updateSearch" role="status" hidden>Search again to update the results.</p><div id="results">${bankResults()}</div>
 ${
   query.component === 0
     ? `<section class="panel donors"><div class="row"><div><h2>Donor network</h2><p>Available ${groups[query.group]} accounts within ${query.radius} km can respond to your request.</p></div>${btn("book:pool", "Create donor request", "red")}</div>
 <small>Demo requests expire in 30 minutes.</small></section>`
     : ""
 }`;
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
    patient: "Reserve stock or open a donor request from Simulator.",
    donor: "Available donors can accept open requests for their saved group.",
    hospital: "Manage Lakeview reservations and inventory.",
    admin: "Review requests and activity across all six centres.",
  };
  return (
    title(
      u.role[0].toUpperCase() + u.role.slice(1) + " dashboard",
      info[u.role],
    ) +
    net.tools(state) +
    (practice ? "" : net.nextSteps(state)) +
    `<section class="panel row"><div><h3>${u.username}</h3><small>${state.profile ? groups[state.profile.group] + " · " + areaNames[state.profile.area] + " · " + (state.profile.available ? "Available" : "Paused") : u.role === "donor" ? "Set up your donor profile to receive matches." : ""}</small></div>
 ${u.role === "donor" ? btn("donor", "Edit donor profile", "red") : u.role === "patient" ? '<a href="#find">Find blood →</a>' : '<a href="#inventory">View inventory →</a>'}
 ${(state.counts || []).map((x) => pill(x.role + " · " + x.total)).join("")}${btn("refresh", "Refresh")}</section><br>` +
    progress(state) +
    overview(state.overview) +
    roleSummary(u) +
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
      ? `<div class="row">${btn("reply:" + r.id, "Accept request", "red")}${btn("ignore:" + r.id, "Ignore")}</div>`
      : "";
  return `<div class="row line">${r.status === "Pending" && !practice ? share(r.id) : ""}${btn("cancel:" + r.id, "Cancel", "text")}${r.status === "Pending" ? "" : btn("close:" + r.id, "Close request")}</div>`;
}
function requests() {
  return `<div class="grid"><div>${
    state.requests
      .filter(
        (r) =>
          requestFilter === "All" || active(r) === (requestFilter === "Open"),
      )
      .map((r) => {
        return `<article id="req-${r.id}" class="stack"><div class="row"><div class="left"><div class="group">${groups[r.group]}</div><div><h3>#${r.id} · ${r.units} units · ${areaNames[r.area]}</h3><small>${r.bank === null ? "Donor network" : banks[r.bank]} · ${new Date(r.created).toLocaleDateString()}</small></div></div>${pill(r.status, ["Closed", "Cancelled", "Expired"].includes(r.status) ? "muted" : "green")}</div>
${r.km != null ? `<small>${r.km.toFixed(1)} km between neighbourhood centres</small>` : ""}
${["Reserved", "Pending"].includes(r.status) && r.expires ? `<small>Expires ${new Date(r.expires).toLocaleString()} · ${r.radius} km radius</small>` : ""}${net.timeline(state, r)}${matchInfo(r)}${controls(r)}</article>`;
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
  const short = data.inventory
    .filter((x) => x.bank === bank && x.gap > 0)
    .sort((a, b) => b.gap - a.gap);
  return (
    title(
      "Inventory planner",
      "Compare current stock with seven-day demand from simulated histories. Scores are experimental.",
    ) +
    `<div class="tabs">${areaNames.map((n, i) => (!localArea(i) ? "" : btn("bank:" + i, n, i === bank ? "active" : ""))).join("")}</div>${net.matrix(state, bank)}${short.length ? `<article class="split"><h3>Whole blood · Forecast shortfalls</h3><div class="flow">${short.map((x) => btn("simulate:" + x.i, groups[x.i % 8] + " · " + x.gap + " short →")).join("")}</div></article>` : ""}<h3 class="heading">Whole blood · Weekly demand</h3><div class="cards">${data.inventory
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
  if (r.candidates != null)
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
  const page = location.hash==="#register"?"register":location.hash.startsWith("#help-") ? "directory" : Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : practice ? "find" : !location.hash || location.hash==="#home" ? "home" : "directory";
  window.lastPage = "#" + page;
  const links = Object.entries(pages)

    .filter(([k]) => (practice?["directory","donate","camps","guide"]:["directory","donate","camps","guide"]).includes(k)||((practice||page==="find")&&k==="find")||((state.user||practice||page==="requests")&&k==="requests"))
    .map(
      ([k, n]) =>
        `<a href="#${k}" class="${page === k ? "active" : ""}">${!practice&&k==="directory"?"Centres":!practice&&k==="donate"?"Donate":n}</a>`,
    )
    .join("");
  document.body.classList.toggle("onboard",isList());
  document.body.classList.toggle("front",page==="home");
  if(!practice)$("body").classList.add("publicSite");
  const simple=page==="home"||page==="register";
  document.body.classList.toggle("simplePage",simple);
  const localeHolder=simple?$(".actions"):$(".utility .wrap");
  if($("#locale").parentElement!==localeHolder)localeHolder.append($("#locale"));
  if(page==="home"||location.hash==="#register"){
    if(live)return;
    $("nav").innerHTML=links;
    $(".cityline").hidden=true;
    $("#main").inert=false;
    if(page==="home")net.landing($("#main"),api,city());
    else enrol();
    return;
  }
  if(location.hash==="#urgent"||location.hash.startsWith("#offer-")){
    if(!live){
      $("nav").innerHTML=links;
      $(".cityline").hidden=true;
      $("#main").inert=false;
      net.startUrgent();
    }
    return;
  }
  if(isList()){
    if(!live){$("nav").innerHTML=links;$(".cityline").hidden=true;$("#main").inert=false;openList()}
    return;
  }
  try {
    if (!live && ["find", "requests", "inventory", "insights"].includes(page))
      $("#main").inert = true;
    $(".cityline").hidden = [
      "directory",
      "donate",
      "about",
      "guide",
      "insights",
      "requests",
    ].includes(page);
    $("#city").value = city();
    $("nav").innerHTML = links;
    if (["directory", "about"].includes(page) && !live) {
      $("#main").innerHTML =
        page === "directory" ? net.directory() : net.publicInfo();
      net.hydrate();
    }
    if (!live && ["donate", "camps", "guide"].includes(page)) {
      $("#main").innerHTML =
        community(page, city(), state, practice) +
        (page === "guide" ? net.education() + guide() : "");
      if (page === "guide") {
        net.hydrate();
        initGuide(api);
      }
    }
    if (["directory","camps","guide","donate","about"].includes(page) && !live) $("#main").inert=false;
    const snapshot = await api(
      "state?area=" + query.area + "&radius=" + query.radius,
    );
    if (live && !state.stock) return;
    if (
      live &&
      state.checked &&
      snapshot.checked &&
      $(".checked small") &&
      page === "find"
    )
      $(".checked small").textContent =
        t("Simulation checked") + " · " + net.when(snapshot.checked);
    if (
      live &&
      JSON.stringify({ ...snapshot, checked: null }) ===
        JSON.stringify({ ...state, checked: null })
    )
      return;
    if (live && (busy || dialog.open)) return;
    if (
      v !== version ||
      (location.hash.slice(1) && location.hash.slice(1) !== page && live)
    )
      return;
    if (
      live &&
      state.user?.username === snapshot.user?.username &&
      snapshot.notices?.[0]?.id > (state.notices?.[0]?.id || 0) &&
      localStorage.dohAlert === "on" &&
      window.Notification?.permission === "granted"
    ) {
      navigator.serviceWorker
        ?.getRegistration()
        .then((reg) =>
          reg?.showNotification("Drop of Hope", {
            body: "New demo activity. Open your dashboard.",
            tag: "activity",
          }),
        )
        .catch(() => {});
    }
    state = snapshot;
    $("nav").innerHTML = links;
    if(state.user&&!$("nav [href='#requests']"))$("nav").insertAdjacentHTML("beforeend",'<a href="#requests">Dashboard</a>');
    const volunteer = $("#volunteer");
    if (practice) {
      volunteer.hidden = true;
      $("#join").hidden = true;
      $("#sync").textContent = "Practice mode";
    }
    volunteer.dataset.act = state.user ? "updates" : "volunteer";
    volunteer.innerHTML = state.user
      ? icon("M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 20q2 2 4 0", 17) +
        " Activity" +
        (state.notices?.filter((n) => !n.seen).length
          ? " (" + state.notices.filter((n) => !n.seen).length + ")"
          : "")
      : heart + " Register as donor";
    $("#join").textContent = state.user ? "Account" : "Sign in";
    data = { inventory: state.plans };
    const stock = query.component
      ? state.products.slice((query.component - 1) * 240)
      : state.stock;
    data.all = state.nearby.map((x) => ({
      ...x,
      count: stock[x.bank * 8 + query.group],
    }));
    data.matches = data.all.filter((x) => x.count >= query.units);
    if (live && page === "find" && $("#results")) {
      paint();
      return;
    }
    if (
      ["guide", "directory", "about"].includes(page) ||
      (live && ["insights", "about"].includes(page))
    )
      return;
    $("#main").innerHTML = {
      find,
      camps: () => community("camps", city(), state, practice),
      donate: () => community("donate", city(), state, practice),
      requests: dashboard,
      inventory: () =>
        community("org", city(), state, practice) +
        net.staff(state, city(), practice) +
        inventory(),
      insights,
      guide,
    }[page]();
    mountMap();
    net.hydrate();
    if (page === "requests" && !live) {
      const id = new URLSearchParams(location.search).get("match");
      if (id && /^\d+$/.test(id)) {
        const match = $("#req-" + id);
        if (match) {
          match.classList.add("highlight");
          match.scrollIntoView({ block: "center" });
        } else
          $("#main").insertAdjacentHTML(
            "afterbegin",
            '<p class="panel">' +
              t(
                state.user
                  ? "This match is unavailable for this profile or has expired."
                  : "Sign in with a matching donor profile to see this demo request.",
              ) +
              "</p>",
          );
      }
    }
    if (scroll) {$("#results")?.setAttribute("tabindex","-1");$("#results")?.focus({preventScroll:true});$("#results")?.scrollIntoView();}
  } catch (e) {
    if (
      v !== version ||
      live ||
      ["donate", "guide", "about", "directory"].includes(page)
    )
      return;
    const retry='<article class="panel"><p>Shared data is unavailable.</p><div class="flow">'+btn("refresh","Try again")+'<a href="/sandbox.html">Try without sign-in</a><a href="#directory">Find a real centre →</a></div></article>';
    if(page==="camps" && $("#drives"))$("#drives").innerHTML=retry;
    else $("#main").innerHTML=retry;
  } finally {
    if (!live && v === version) $("#main").inert = false;
  }
}
function onboard() {
  const alias="donor_"+crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  modal("Demo donor profile",`<form id="onboard" class="stack">
    <small>Use fictional details only. No real donation alerts.</small>
    <div id="prefs" class="stack">
      <strong>1 / 2 · Matching preferences</strong>
      ${select("Blood group","group",groups,query.group)}
      ${select("City","metro",cities,city())}
      <label>Area<select name="area"></select></label>
      <label class="optIn"><input type="checkbox" name="available">Receive simulated matches</label>
      <button class="red" type="submit">Continue →</button>
    </div>
    <div id="credentials" class="stack" hidden>
      <strong>2 / 2 · Demo sign-in</strong><small id="recap"></small>
      <label>Username<input required name="username" pattern="[a-z0-9_]{3,32}" maxlength="32" value="${alias}" autocomplete="username"></label>
      <small>3–32 lowercase letters, numbers or underscores</small>
      <label>Demo password<input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="72"></label>
      <small>Use a unique password of at least 10 characters. No password reset.</small>
      <label class="optIn"><input type="checkbox" id="reveal">Show password</label>
      <div class="row"><button type="button" id="prev">Back</button><button class="red" id="finish" type="submit">Create demo profile</button></div>
    </div>
    <div role="alert" id="issue"></div>
  </form>`);
  const f=$("#onboard"), fields=f.elements, first=$("#prefs"), last=$("#credentials"), issue=$("#issue"), finish=$("#finish"), prev=$("#prev");
  function areas(){
    const start=Number(fields.metro.value)*6;
    fields.area.replaceChildren(...areaNames.slice(start,start+6).map((a,i)=>new Option(a,start+i)));
  }
  areas();
  fields.area.value=query.area;
  fields.metro.onchange=areas;
  $("#reveal").onchange=e=>fields.password.type=e.target.checked?"text":"password";
  function step(two){
    first.hidden=two;
    last.hidden=!two;
    fields.password.disabled=fields.username.disabled=!two;
    issue.textContent="";
    (two?fields.username:fields.group).focus();
  }
  step(false);
  prev.onclick=()=>step(false);
  let created=false;
  f.onsubmit=async e=>{
    e.preventDefault();
    e.stopPropagation();
    if(busy)return;
    const profile={area:+fields.area.value,group:+fields.group.value,available:fields.available.checked};
    if(!first.hidden){
      $("#recap").textContent=[groups[profile.group],cities[+fields.metro.value],areaNames[profile.area],t(profile.available?"Available":"Paused")].join(" · ");
      step(true);
      return;
    }
    if(new TextEncoder().encode(fields.password.value).length>72){
      issue.textContent="Password must fit within 72 bytes.";
      return;
    }
    const close=$("#modal [data-act=dismiss]");
    dialog.oncancel=e=>e.preventDefault();
    busy=close.disabled=prev.disabled=finish.disabled=true;
    issue.textContent=t("Saving…");
    try{
      if(!created){
        await api("register",{username:fields.username.value,password:fields.password.value,role:"donor"});
        created=true;
        fields.password.value="";
        fields.password.disabled=fields.username.disabled=true;
        fields.password.required=false;
        prev.hidden=true;
        finish.textContent=t("Retry profile");
      }
      await api("profile",profile);
      requestFilter="All";
      dialog.close();
      history.replaceState(null,"","#requests");
      modal("Demo profile ready",`<p>${profile.available?"You can now respond to simulated requests.":"Matching is paused. You can turn it on from your dashboard."}</p>${btn("dismiss","View dashboard","red")}`);
      await render();
    }catch(err){
      issue.textContent=(created?t("Account created. Retry saving your preferences.")+" ":"")+err.message;
    }finally{
      dialog.oncancel=null;
      busy=close.disabled=prev.disabled=finish.disabled=false;
    }
  };
}
function auth(register = false, volunteer = false) {
  const heading = register ? "Create account" : "Sign in";
  modal(
    heading,
    `<p>Use a fictional username, a unique demo password and fictional profile details. No email required. Save your login privately. There is no password recovery in this demo.</p>
 <form id="${register ? "register" : "login"}" class="stack">
 <label>Username<input required pattern="[a-z0-9_]{3,32}" placeholder="Lowercase letters, digits or _" name="username" autocomplete="username"></label>
 <label>Password<input type="password" name="password" minlength="10" maxlength="72" required autocomplete="${register ? "new" : "current"}-password" placeholder="At least 10 characters"></label>
 ${register ? '<label>Account type<select name="role"><option value="patient">Patient</option><option value="donor">Donor</option></select></label>' : ""}
 <button class="red full">${heading}</button></form>
 ${btn(register ? "account" : "register", register ? "Already registered? Sign in" : "Create account", "text")}`,
  );
  if (volunteer) $("#register [name=role]").value = "donor";
  $("#modal [name=username]").focus();
}
let busy = false;
async function save(path, body = {}, route) {
  if (busy) return;
  busy = true;
  try {
    const submit = document.querySelector(
      "dialog[open] form button[type=submit],dialog[open] form button.red",
    );
    if (submit) {
      submit.disabled = true;
      submit.setAttribute("aria-busy", "true");
    }
    try {
      await api(path, body);
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.removeAttribute("aria-busy");
      }
    }
    if (["register", "login", "logout", "requests","split"].includes(path))
      requestFilter = "All";
    if (["register", "login"].includes(path) && sessionStorage.resume) {
      const pending = JSON.parse(sessionStorage.resume);
      sessionStorage.removeItem("resume");
      if (
        ["", "#find"].includes(location.hash) &&
        JSON.stringify(query) === JSON.stringify(pending.query)
      ) {
        dialog.close();
        await render();
        if (state.user?.role === "patient") {
          const target = [
            ...document.querySelectorAll("[data-act^='book:']"),
          ].find((b) => b.dataset.act === "book:" + pending.arg);
          if (target) {
            target.click();
            return;
          }
        }
      }
    }
    if (["register", "login"].includes(path) && sessionStorage.joinDrive) {
      const camp = Number(sessionStorage.joinDrive);
      sessionStorage.removeItem("joinDrive");
      dialog.close();
      if (location.hash === "#camps") {
        await render();
        const target = document.querySelector(
          '[data-tool="join:' + camp + '"]',
        );
        if (target) {
          target.scrollIntoView({ block: "center" });
          target.focus();
        }
        return;
      }
    }
    if (path==="register" && body.role==="donor"){
      dialog.close();history.replaceState(null,"","#requests");await render();
      if(state.user?.role==="donor"&&!state.profile)document.querySelector('[data-act="donor"]')?.click();
      return;
    }
    if (path === "logout") {
      localStorage.removeItem("dohAlert");
      sessionStorage.removeItem("resume");
    }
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
  if(type==="partial"){
    query.units=id;remember(query);render(true);return;
  }
  if(type==="book" && arg==="split" && state.user?.role==="patient"){
    const parts=net.allocation(data.all,query);
    if(parts.length>3 || parts.reduce((n,x)=>n+x.units,0)!==query.units)return render(true);
    modal("Review request",`<p>${groups[query.group]} · ${net.products[query.component]} · ${query.units} units</p>${parts.map(x=>`<p>${banks[x.bank]} · ${x.units}</p>`).join("")}<p>Separate demo holds expire in 30 minutes. If stock changes, the whole request is rolled back.</p><button class="red full" id="reserveBoth">Confirm demo request</button>`);
    $("#reserveBoth").onclick=()=>save("split",{...query,parts},"requests");return;
  }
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
  if (type === "volunteer")
    state.user ? (location.hash = "requests") : b.id==="volunteer" ? (location.hash="register") : onboard();
  if (type === "less" || type === "more") {
    const units = $("#units");
    type === "less" ? units.stepDown() : units.stepUp();
    checkFilters();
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
  if (type === "dismiss") {
    sessionStorage.removeItem("resume");
    sessionStorage.removeItem("joinDrive");
    dialog.close();
  }
  if (type === "account") {
    if (!state.user) auth();
    else
      modal(
        "Account",
        `<p>${state.user.username} · ${state.user.role}</p>${btn("logout", "Sign out", "red full")}`,
      );
  }
  if (type === "register") auth(true);
  if (type === "logout") save("logout", {}, "find");
  if (type === "refresh") render();
  if (type === "book" && state.user?.role !== "patient") {
    if (!state.user) {
      sessionStorage.setItem("resume", JSON.stringify({ query, arg }));
      auth();
    } else notify("Use a patient account to open a request.");
    return;
  }
  if (type === "bank") {
    bank = id;
    render();
  }
  if (type === "donor")
    modal(
      "Donor profile",
      `<p>This profile is saved to your demo account. Use fictional details only.</p><form id="profile" class="stack">${select("Blood group", "group", groups, state.profile?.group ?? query.group)}${select(
        "Area",
        "area",
        areaNames.map((a, i) => cities[Math.floor(i / 6)] + " · " + a),
        state.profile?.area ?? query.area,
      )}${select("Availability", "available", ["Paused", "Available"], Number(state.profile?.available ?? true))}<button class="red full">Save profile</button></form>`,
    );
  if (type === "book")
    modal(
      "Review request",
      `<p>${groups[query.group]} · ${query.units} units · ${areaNames[query.area]}</p><b>${net.products[query.component]}</b><h3>${arg === "pool" ? "Donor network" : banks[id]}</h3><p>${arg === "pool" ? `Available same-group donors within ${query.radius} km can accept from their dashboard.` : "A reservation holds simulated stock. Cancel to release it."} Pending requests and reservations expire after 30 minutes. No real requests are sent. Up to three active requests per account.</p>${btn("confirm:" + arg, "Confirm demo request", "red full")}`,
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
  if (["reply", "ignore", "cancel", "close"].includes(type))
    commit({ type, id });
});
document.addEventListener("change", (e) => {
  if (e.target.id === "sort") {
    sortBy = e.target.value;
    sessionStorage.dohSort = sortBy;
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
    remember(query);
    localStorage.setItem("area", query.area);
    selected = null;
    render(true);
  } else if (e.target.id === "profile")
    commit({ type: "profile", ...fields, available: !!fields.available });
  else commit({ type: "adjust", ...fields });
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#main") {
    history.replaceState(null, "", window.lastPage || "#find");
    $("#main").focus();
    return;
  }
  scrollTo(0, 0);
  render();
});
window.addEventListener("focus", () => {
  if (!dialog.open && !busy && location.hash === "#requests")
    render(false, true);
});
setup({ snapshot: () => state, btn, modal, notify, city, practice, render });
net.initNetwork({
  city,
  state: () => state,
  save,
  modal,
  render,
  auth,
  notify,
  switchArea,
  expand() {
    query.radius = 50;
    remember(query);
    render(true);
  },
});
$("#locale").addEventListener("change", () => remember(readSearch()), true);
window.addEventListener("pagehide", () => remember(readSearch()));
if (lite) {
  document.body.classList.add("lite");
  $("#lite").textContent = "Standard mode";
}
translate();
render();

let pendingSync = false,
  timerSync;
function resync() {
  if (
    busy ||
    dialog.open ||
    (document.hidden && localStorage.dohAlert !== "on")
  ) {
    pendingSync = true;
    return;
  }
  pendingSync = false;
  clearTimeout(timerSync);
  timerSync = setTimeout(() => render(false, true), 180);
}
dialog.addEventListener("cancel", () => sessionStorage.removeItem("resume"));
dialog.addEventListener("close", () => {
  if (pendingSync) resync();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) resync();
});
setInterval(resync, 30000);
listen(resync);
