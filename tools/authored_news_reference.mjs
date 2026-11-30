// Offline authored news preview for the existing inactive catalog. No gameplay authority, network or models.
export function compileAuthoredNewsDraft(catalog) {
  if (!catalog || catalog.version !== "narrative-fixture-v0.1" || catalog.status !== "draft_inactive" || !Array.isArray(catalog.news)) throw new TypeError("invalid inactive news catalog");
  const templates = new Map();
  for (const row of catalog.news) {
    if (!row || !/^NEWS-F[0-9]{2}$/.test(row.id) || templates.has(row.id) || row.status !== "draft_inactive" || typeof row.template !== "string" || row.template.length > 1000) throw new TypeError("invalid draft news template");
    const tokens = [...row.template.matchAll(/\{([a-z_]+)\}/g)].map(m => m[1]);
    if (tokens.length !== 2 || !tokens.includes("source") || !tokens.includes("public_claim") || /[{}]/.test(row.template.replace(/\{[a-z_]+\}/g, ""))) throw new TypeError("unsupported draft news placeholder");
    templates.set(row.id, row.template);
  }
  return Object.freeze({
    version: catalog.version,
    ids: Object.freeze([...templates.keys()].sort()),
    // Development preview only: inputs must be authored/authorized text. This does not authorize publication.
    preview(id, fields) {
      if (!templates.has(id)) throw new RangeError("unknown draft news template");
      if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new TypeError("invalid preview fields");
      const d = Object.getOwnPropertyDescriptors(fields);
      if (Reflect.ownKeys(d).length !== 2 || !["source", "public_claim"].every(k => Object.hasOwn(d, k) && Object.hasOwn(d[k], "value") && typeof d[k].value === "string" && d[k].value.trim() === d[k].value && d[k].value.length > 0 && d[k].value.length <= 500 && !/[\u0000-\u001f\u007f]/.test(d[k].value))) throw new TypeError("invalid preview fields");
      return templates.get(id).replace(/\{([a-z_]+)\}/g, (_, key) => d[key].value);
    }
  });
}
