export const SIZES = ["micro", "sme", "midcap", "large"];

export const SECTORS = ["defense", "dual-use"];

export const PROJECT_TYPES = ["r&d", "innovation", "production", "procurement", "infrastructure", "scale-up"];

export const NEEDS = ["grant", "loan", "equity", "acceleration", "networking", "market_access"];

export function profileLevels(profile) {
  const levels = [];
  if (profile.eu) levels.push("eu");
  if (profile.nato) levels.push("nato");
  if (profile.associated) levels.push("associated");
  if (profile.france) levels.push("france");
  return levels;
}

function levelLabel(level) {
  return { eu: "EU", nato: "NATO", associated: "EU-associated country", france: "France" }[level] || level;
}

export function evaluateProgram(program, profile) {
  const e = program.eligibility;
  const failed = [];
  const levels = profileLevels(profile);

  if (!e.levels.some((l) => levels.includes(l))) {
    failed.push({
      field: "geography",
      message: `Requires establishment in: ${e.levels.map(levelLabel).join(" or ")}`,
    });
  }
  if (!e.sizes.includes(profile.size)) {
    failed.push({ field: "size", message: `Open to company sizes: ${e.sizes.join(", ")}` });
  }
  if (!e.sectors.includes(profile.sector)) {
    failed.push({ field: "sector", message: `Open to sectors: ${e.sectors.join(", ")}` });
  }
  if (!e.projectTypes.includes(profile.projectType)) {
    failed.push({ field: "projectType", message: `Open to project types: ${e.projectTypes.join(", ")}` });
  }
  if (e.ownership === "eu_controlled" && !profile.euControlled) {
    failed.push({ field: "ownership", message: "Requires EU ownership and control of the applicant" });
  }
  if (e.minPartners && (profile.partners || 0) < e.minPartners) {
    failed.push({ field: "partners", message: `Requires a consortium of at least ${e.minPartners} partners (you entered ${profile.partners || 0})` });
  }
  if (e.minCountries && (profile.countries || 0) < e.minCountries) {
    failed.push({ field: "countries", message: `Requires partners from at least ${e.minCountries} different countries (you entered ${profile.countries || 0})` });
  }
  const trlMin = e.trlMin ?? 1;
  const trlMax = e.trlMax ?? 9;
  if (profile.trl < trlMin || profile.trl > trlMax) {
    failed.push({ field: "trl", message: `Requires TRL ${trlMin}-${trlMax} (your project is TRL ${profile.trl})` });
  }

  const matchedNeeds = e.needs.filter((n) => profile.needs.includes(n));
  if (matchedNeeds.length === 0) {
    failed.push({ field: "needs", message: `Does not match your funding needs (${profile.needs.join(", ") || "none selected"})` });
  }

  const eligible = failed.length === 0;
  let score = 0;
  if (eligible) {
    score = matchedNeeds.length * 10;
    if (!program.indirect && !program.channelOnly) score += 5;
    if (e.levels.includes(levels[0])) score += 2;
  }

  return { program, eligible, score, failed, matchedNeeds };
}

export function evaluateAll(programs, profile) {
  const results = programs.map((p) => evaluateProgram(p, profile));
  const matches = results.filter((r) => r.eligible).sort((a, b) => b.score - a.score);
  const nearMisses = results
    .filter((r) => !r.eligible && r.failed.length <= 2)
    .sort((a, b) => a.failed.length - b.failed.length);
  const excluded = results.filter((r) => !r.eligible && r.failed.length > 2);
  return { matches, nearMisses, excluded };
}
