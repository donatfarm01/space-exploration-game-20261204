// log.js — one job: the discovery log and the survey objectives.
// Every survey writes one entry here; the HUD draws the list, newest first.

/** An empty log: entries newest-first, plus the running credit total. */
export function createLog() {
  return { entries: [], credits: 0 };
}

/** Record a surveyed site: its name, blurb and credits earned. */
export function addDiscovery(log, site) {
  log.entries.unshift({
    title: site.name,
    kind: site.kind,
    blurb: site.blurb,
    credits: site.credits,
    rare: site.rare,
  });
  log.credits += site.credits;
  if (log.entries.length > 7) log.entries.length = 7;
}

/** Record a plain note (refuel, rescue, warning) without credits. */
export function addNote(log, title, blurb) {
  log.entries.unshift({ title, kind: 'note', blurb, credits: 0, rare: false });
  if (log.entries.length > 7) log.entries.length = 7;
}

/** How many survey sites have been logged (stations that pay 0 still count). */
export function surveyedCount(world) {
  return world.sites.filter((s) => s.surveyed).length;
}

/** How many sites there are to survey (depots included: Anchorage counts). */
export function surveyTotal(world) {
  return world.sites.length;
}
