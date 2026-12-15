import { evaluateAll, SIZES, SECTORS, PROJECT_TYPES, NEEDS } from "./engine.js";
import { COUNTRIES } from "./countries.js";

const SIZE_LABELS = {
  micro: "Micro enterprise (< 10 employees)",
  sme: "SME (< 250 employees)",
  midcap: "Mid-cap (250 - 3,000 employees)",
  large: "Large enterprise (> 3,000 employees)",
};
const SECTOR_LABELS = { defense: "Defence-only project", "dual-use": "Dual-use (civil + defence)" };
const PROJECT_TYPE_LABELS = {
  "r&d": "Research & development",
  innovation: "Innovation / technology maturation",
  production: "Production capacity",
  procurement: "Procurement / joint purchasing",
  infrastructure: "Infrastructure / logistics (military mobility, host nation support)",
  "scale-up": "Scale-up / industrialisation",
};
const NEED_LABELS = {
  grant: "Grant / subsidy",
  loan: "Loan / debt financing",
  equity: "Equity investment",
  acceleration: "Accelerator / incubation",
  networking: "Networking / matchmaking",
  market_access: "Market access (tenders, procurement channels)",
};
const LEVEL_LABELS = { eu: "European Union", nato: "NATO", national: "National" };

const state = {
  programs: [],
  profile: {
    country: "FR",
    size: "sme",
    euControlled: true,
    sector: "dual-use",
    projectType: "r&d",
    trl: 5,
    partners: 1,
    countries: 1,
    needs: ["grant"],
  },
};

function countryFlags(code) {
  const c = COUNTRIES.find((x) => x.code === code) || COUNTRIES[0];
  return { eu: c.eu, nato: c.nato, associated: c.associated, france: c.france };
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const child of children) node.append(child);
  return node;
}

function field(labelText, input) {
  return el("label", { class: "field" }, [el("span", { class: "field-label" }, [labelText]), input]);
}

function renderForm(container) {
  const p = state.profile;
  const countrySelect = el("select", { id: "f-country" },
    COUNTRIES.map((c) => el("option", { value: c.code, selected: c.code === p.country ? "selected" : null }, [c.name])));
  countrySelect.addEventListener("change", () => { p.country = countrySelect.value; });

  const sizeSelect = el("select", { id: "f-size" },
    SIZES.map((s) => el("option", { value: s, selected: s === p.size ? "selected" : null }, [SIZE_LABELS[s]])));
  sizeSelect.addEventListener("change", () => { p.size = sizeSelect.value; });

  const ownershipSelect = el("select", { id: "f-ownership" }, [
    el("option", { value: "yes", selected: p.euControlled ? "selected" : null }, ["Yes — owned and controlled in the EU/EEA"]),
    el("option", { value: "no", selected: p.euControlled ? null : "selected" }, ["No — third-country ownership or control"]),
  ]);
  ownershipSelect.addEventListener("change", () => { p.euControlled = ownershipSelect.value === "yes"; });

  const sectorSelect = el("select", { id: "f-sector" },
    SECTORS.map((s) => el("option", { value: s, selected: s === p.sector ? "selected" : null }, [SECTOR_LABELS[s]])));
  sectorSelect.addEventListener("change", () => { p.sector = sectorSelect.value; });

  const typeSelect = el("select", { id: "f-projectType" },
    PROJECT_TYPES.map((t) => el("option", { value: t, selected: t === p.projectType ? "selected" : null }, [PROJECT_TYPE_LABELS[t]])));
  typeSelect.addEventListener("change", () => { p.projectType = typeSelect.value; });

  const trlInput = el("input", { id: "f-trl", type: "range", min: "1", max: "9", step: "1", value: String(p.trl) });
  const trlValue = el("strong", {}, [`TRL ${p.trl}`]);
  trlInput.addEventListener("input", () => { p.trl = Number(trlInput.value); trlValue.textContent = `TRL ${p.trl}`; });

  const partnersInput = el("input", { id: "f-partners", type: "number", min: "1", max: "50", value: String(p.partners) });
  partnersInput.addEventListener("change", () => { p.partners = Number(partnersInput.value) || 1; });

  const countriesInput = el("input", { id: "f-countries", type: "number", min: "1", max: "30", value: String(p.countries) });
  countriesInput.addEventListener("change", () => { p.countries = Number(countriesInput.value) || 1; });

  const needsBox = el("div", { class: "checkbox-group" },
    NEEDS.map((n) => {
      const cb = el("input", { type: "checkbox", value: n, checked: p.needs.includes(n) ? "checked" : null });
      cb.addEventListener("change", () => {
        if (cb.checked && !p.needs.includes(n)) p.needs.push(n);
        if (!cb.checked) p.needs = p.needs.filter((x) => x !== n);
      });
      return el("label", { class: "checkbox" }, [cb, NEED_LABELS[n]]);
    }));

  const submit = el("button", { type: "submit", class: "primary" }, ["Find matching funding"]);

  const form = el("form", { id: "profile-form", onsubmit: (ev) => { ev.preventDefault(); renderResults(container); } }, [
    el("h2", {}, ["1. Your company"]),
    field("Country of establishment", countrySelect),
    field("Company size", sizeSelect),
    field("EU ownership and control", ownershipSelect),
    el("h2", {}, ["2. Your project"]),
    field("Sector", sectorSelect),
    field("Project type", typeSelect),
    field("Technology Readiness Level", el("div", { class: "trl-row" }, [trlInput, trlValue])),
    field("Planned consortium size (partners)", partnersInput),
    field("Number of distinct countries in the consortium", countriesInput),
    el("h2", {}, ["3. What you are looking for"]),
    needsBox,
    submit,
  ]);
  container.replaceChildren(form);
}

function badge(text, cls) {
  return el("span", { class: `badge ${cls}` }, [text]);
}

function programDetail(p) {
  const relatedNames = (p.related || [])
    .map((id) => state.programs.find((x) => x.id === id))
    .filter(Boolean)
    .map((x) => x.name);
  return el("details", { class: "detail" }, [
    el("summary", {}, ["Programme presentation"]),
    el("h4", {}, ["Objective"]),
    el("p", {}, [p.objective]),
    el("h4", {}, ["Conditions to get the funding/support"]),
    el("ul", {}, (p.conditions || []).map((c) => el("li", {}, [c]))),
    el("h4", {}, ["What is NOT included"]),
    el("ul", { class: "exclusions" }, (p.exclusions || []).map((c) => el("li", {}, [c]))),
    relatedNames.length
      ? el("p", { class: "related" }, ["Equivalent / related programmes: " + relatedNames.join(" · ")])
      : null,
  ].filter(Boolean));
}

function resultCard(r) {
  const p = r.program;
  const badges = [badge(LEVEL_LABELS[p.level], `level-${p.level}`)];
  if (p.indirect) badges.push(badge("Indirect access", "indirect"));
  if (p.channelOnly) badges.push(badge("Procurement channel — not a grant", "channel"));
  if (r.matchedNeeds.length) badges.push(badge(`Matches: ${r.matchedNeeds.join(", ")}`, "need"));

  return el("article", { class: "card" }, [
    el("header", {}, [el("h3", {}, [p.name]), el("div", { class: "badges" }, badges)]),
    el("p", { class: "type" }, [`${p.type} — ${p.source}`]),
    el("p", {}, [p.summary]),
    el("p", { class: "funding" }, [p.funding]),
    programDetail(p),
    el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer" }, ["Official page →"]),
  ]);
}

function nearMissCard(r) {
  const p = r.program;
  return el("li", {}, [
    el("strong", {}, [p.name]),
    " — missing: " + r.failed.map((f) => f.message).join("; "),
  ]);
}

function renderResults(container) {
  const profile = { ...state.profile, ...countryFlags(state.profile.country) };
  const { matches, nearMisses } = evaluateAll(state.programs, profile);

  const results = el("section", { class: "results" }, [
    el("h2", {}, [`${matches.length} matching programme${matches.length === 1 ? "" : "s"} for your profile`]),
    matches.length
      ? el("div", { class: "cards" }, matches.map(resultCard))
      : el("p", { class: "empty" }, ["No programme matches all criteria. Check the near misses below — relaxing one criterion may unlock several options."]),
  ]);
  if (nearMisses.length) {
    results.append(el("h3", {}, ["Near misses (1-2 criteria away)"]),
      el("ul", { class: "near-misses" }, nearMisses.slice(0, 8).map(nearMissCard)));
  }
  const again = el("button", { class: "secondary", onclick: () => renderForm(container) }, ["← Edit my answers"]);
  container.replaceChildren(results, again);
}

function renderLibrary(container) {
  const cards = state.programs.map((p) =>
    el("article", { class: "card" }, [
      el("header", {}, [el("h3", {}, [p.name]), el("div", { class: "badges" }, [badge(LEVEL_LABELS[p.level], `level-${p.level}`)])]),
      el("p", { class: "type" }, [`${p.type} — ${p.source}`]),
      el("p", {}, [p.summary]),
      el("p", { class: "funding" }, [p.funding]),
      programDetail(p),
      el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer" }, ["Official page →"]),
    ])
  );
  container.replaceChildren(
    el("section", { class: "results" }, [
      el("h2", {}, [`Programme library — ${state.programs.length} programmes`]),
      el("p", { class: "muted" }, ["Browse all EU, NATO and national programmes. Use the Finder to see which ones match your profile."]),
      el("div", { class: "cards" }, cards),
    ])
  );
}

async function init() {
  const app = document.getElementById("app");
  try {
    const res = await fetch("data/programs.json");
    state.programs = await res.json();
  } catch (err) {
    app.replaceChildren(el("p", { class: "error" }, [
      "Could not load data/programs.json. Serve the folder over HTTP, e.g. ",
      el("code", {}, ["python3 -m http.server 8000"]), ", then open http://localhost:8000",
    ]));
    return;
  }
  const content = el("div", { id: "view" });
  const nav = el("nav", { class: "tabs" }, [
    el("button", { class: "tab active", onclick: () => { setTab(0); renderForm(content); } }, ["Funding finder"]),
    el("button", { class: "tab", onclick: () => { setTab(1); renderLibrary(content); } }, ["Programme library"]),
  ]);
  function setTab(i) {
    [...nav.children].forEach((b, j) => b.classList.toggle("active", i === j));
  }
  app.replaceChildren(nav, content);
  renderForm(content);
}

init();
