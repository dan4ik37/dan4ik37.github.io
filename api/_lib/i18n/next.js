// api/_lib/i18n/next.js — joins the string parts of the new site (next-<piece>.js) with the old dictionaries ui.js and spa.js.
export function mergeParts(ui, spa, parts) {
  const join = k => Object.assign({}, ...parts.map(p => p[k] || {}));
  return { ui: { ...ui, ...join('ui') }, spa: { texts: { ...spa.texts, ...join('spa') }, patterns: [...parts.flatMap(p => p.patterns || []), ...(spa.patterns || [])], skip: [...(spa.skip || []), ...parts.flatMap(p => p.skip || [])] } };
}
