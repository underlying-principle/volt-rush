// Pull Asphalt 8 release metadata from the iTunes search API.
const r = await fetch('https://itunes.apple.com/search?term=asphalt+8+airborne&entity=software&limit=5&country=us');
const d = await r.json();
const a = d.results.find(x => (x.trackName || '').toLowerCase().includes('asphalt 8'));
if (!a) { console.log('NOT FOUND'); process.exit(0); }
console.log(JSON.stringify({
  trackId: a.trackId, bundleId: a.bundleId, version: a.version,
  updated: a.currentVersionReleaseDate, released: a.releaseDate,
  rating: a.averageUserRating, ratings: a.userRatingCount,
  notes: a.releaseNotes, genres: a.genres,
}, null, 1));
