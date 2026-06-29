/* ── Shared grievance dataset — used by GrievanceDeck & LiveComplaintMap ── */

export const TIME_WINDOWS = [
  { label: '1 Hour',  hours: 1    },
  { label: '6 Hours', hours: 6    },
  { label: '1 Day',   hours: 24   },
  { label: '7 Days',  hours: 168  },
  { label: '30 Days', hours: 720  },
  { label: '1 Year',  hours: 8760 },
];

function makeGrievances() {
  const types    = ['Missed Collection','Overflowing Bin','Road Blockage','Illegal Dumping','Drain Clogging','Odour Complaint','Bin Damage'];
  const statuses = ['open','in_progress','resolved'];
  const wards    = ['Ward 1','Ward 2','Ward 3','Ward 4','Ward 5','Ward 6','Ward 7','Ward 8','Ward 9','Ward 10'];
  const now      = Date.now();
  // Use a fixed seed-like approach so both components see identical data
  const rng = (seed) => { let x = Math.sin(seed) * 10000; return x - Math.floor(x); };
  // Skew creation times toward "recent" so every time-window tab (1 Hour
  // through 1 Year) has a realistic, non-empty set to show — a uniform
  // spread over the full year left the default "7 Days" view almost always
  // empty even though the heatmap (which ignores the time filter) was full.
  const pickHoursAgo = (seed) => {
    const band = rng(seed);
    if (band < 0.40) return rng(seed + 0.1) * 24;                    // 40% — last 24h
    if (band < 0.70) return 24   + rng(seed + 0.1) * (168 - 24);     // 30% — 1–7 days
    if (band < 0.90) return 168  + rng(seed + 0.1) * (720 - 168);    // 20% — 7–30 days
    return               720  + rng(seed + 0.1) * (8700 - 720);      // 10% — 30 days–1 yr
  };
  return Array.from({ length: 48 }, (_, i) => {
    const hoursAgo = pickHoursAgo(i * 3 + 1);
    return {
      id:         `GRV-${1000 + i}`,
      type:       types[Math.floor(rng(i * 3 + 2) * types.length)],
      ward:       wards[Math.floor(rng(i * 3 + 3) * wards.length)],
      status:     statuses[Math.floor(rng(i * 3 + 4) * statuses.length)],
      priority:   rng(i * 3 + 5) > 0.7 ? 'high' : rng(i * 3 + 6) > 0.5 ? 'medium' : 'low',
      lat:        16.495 + rng(i * 3 + 7) * 0.055,
      lng:        80.485 + rng(i * 3 + 8) * 0.04,
      createdAt:  new Date(now - hoursAgo * 3600000),
      resolvedIn: rng(i * 3 + 9) > 0.4 ? +(1 + rng(i * 3 + 10) * 47).toFixed(1) : null,
      citizen:    `Citizen #${1000 + i}`,
    };
  });
}

export const ALL_GRIEVANCES = makeGrievances();
