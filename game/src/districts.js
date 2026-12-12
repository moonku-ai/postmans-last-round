// The five districts of the last round. Each one is bigger, tighter on time
// and adds a reason the route matters: more one-way streets, toll gates that
// trade stamps for shortcuts, and trams patrolling the avenues.

export const DISTRICTS = [
  {
    name: 'District 1 — Bakery Rows',
    cols: 13, rows: 10, seconds: 150, parcels: 3,
    oneWays: 2, tolls: 1, trams: 1, stamps: 10, ladders: 1, whistles: 1,
    braid: 0.10, note: 'Learn the round: three parcels, then the post office.',
  },
  {
    name: 'District 2 — Weaver\'s Quarter',
    cols: 15, rows: 11, seconds: 165, parcels: 3,
    oneWays: 5, tolls: 2, trams: 1, stamps: 12, ladders: 1, whistles: 2,
    braid: 0.09, note: 'One-way lanes start deciding your route for you.',
  },
  {
    name: 'District 3 — Tramway Market',
    cols: 17, rows: 12, seconds: 180, parcels: 4,
    oneWays: 8, tolls: 3, trams: 2, stamps: 14, ladders: 2, whistles: 2,
    braid: 0.08, note: 'Two trams, four parcels, tolls on the short cuts.',
  },
  {
    name: 'District 4 — Customs Hill',
    cols: 19, rows: 13, seconds: 195, parcels: 4,
    oneWays: 12, tolls: 4, trams: 2, stamps: 16, ladders: 2, whistles: 3,
    braid: 0.07, note: 'Wrong turns cost dawn. Spend stamps or walk far.',
  },
  {
    name: 'District 5 — The Sorting Office',
    cols: 21, rows: 14, seconds: 210, parcels: 5,
    oneWays: 16, tolls: 5, trams: 3, stamps: 18, ladders: 3, whistles: 3,
    braid: 0.06, note: 'The last round. Five parcels before the sun is up.',
  },
];

export function districtByIndex(index) {
  return DISTRICTS[Math.min(index, DISTRICTS.length - 1)];
}
