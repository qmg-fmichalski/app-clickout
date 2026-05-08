function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return lo === hi ? sorted[lo] : sorted[lo] + (idx - lo) * (sorted[hi] - sorted[lo]);
}

const LATENCY_CUTOFF_S = 10;

function computeStats(rows) {
  if (!rows.length) return null;
  const n = rows.length;
  const converted = rows.filter(r => Number(r.converted) === 1).length;
  const latencies = rows.map(r => Number(r.clickout_processing_s)).sort((a, b) => a - b);
  const mean = latencies.reduce((s, v) => s + v, 0) / n;
  return {
    totalClickouts: n,
    overallConversionRate: converted / n,
    medianLatencyS: percentile(latencies, 50),
    meanLatencyS: mean,
    p75LatencyS: percentile(latencies, 75),
    avgGross: Number(rows.find(r => r.avg_gross)?.avg_gross) || 0,
  };
}

function computeBinsFromRaw(rows, avgGross) {
  const map = {};
  rows.forEach(r => {
    const k = Number(r.bin_lower_s);
    if (!map[k]) map[k] = { bin_lower: k, bin_label: r.bin_label, n_clickouts: 0, n_converted: 0 };
    map[k].n_clickouts++;
    if (Number(r.converted) === 1) map[k].n_converted++;
  });

  const bins = Object.values(map).sort((a, b) => a.bin_lower - b.bin_lower);
  bins.forEach(b => { b.conversion_rate = b.n_clickouts > 0 ? b.n_converted / b.n_clickouts : 0; });

  const bl = bins.filter(b => b.bin_lower === 2 || b.bin_lower === 3);
  const blRate = bl.length > 0
    ? bl.reduce((s, b) => s + b.n_converted, 0) / bl.reduce((s, b) => s + b.n_clickouts, 0)
    : 0;

  bins.forEach(b => {
    b.baseline_rate = blRate;
    b.missed_conversions = Math.max(0, (blRate - b.conversion_rate) * b.n_clickouts);
    b.missed_revenue = b.missed_conversions * Number(avgGross);
  });

  return { bins, baselineRate: blRate };
}

function getDateRange(rows) {
  const ts = rows.map(r => r.timestamp || r.clickout_date).filter(Boolean).sort();
  if (!ts.length) return null;
  return { min: ts[0].slice(0, 10), max: ts[ts.length - 1].slice(0, 10) };
}

function buildChartData(preBins, postBins) {
  const allKeys = new Map();
  [...preBins, ...postBins].forEach(b => { if (!allKeys.has(b.bin_lower)) allKeys.set(b.bin_lower, b.bin_label); });
  const preMap = new Map(preBins.map(b => [b.bin_lower, b]));
  const postMap = new Map(postBins.map(b => [b.bin_lower, b]));
  return [...allKeys.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([lower, label]) => {
      const pre = preMap.get(lower);
      const post = postMap.get(lower);
      return {
        bin_label: label,
        bin_lower: lower,
        pre_n: pre?.n_clickouts ?? null,
        pre_rate: pre != null ? Number(pre.conversion_rate.toFixed(4)) : null,
        pre_missed: pre?.missed_conversions ?? null,
        pre_revenue: pre?.missed_revenue ?? null,
        post_n: post?.n_clickouts ?? null,
        post_rate: post != null ? Number(post.conversion_rate.toFixed(4)) : null,
        post_missed: post?.missed_conversions ?? null,
        post_revenue: post?.missed_revenue ?? null,
      };
    });
}

function processRaw(rows) {
  const filtered = rows.filter(r => Number(r.clickout_processing_s) <= LATENCY_CUTOFF_S);
  const avgGross = Number(filtered.find(r => r.avg_gross)?.avg_gross) || 0;
  const preRows = filtered.filter(r => r.period === 'pre_release');
  const postRows = filtered.filter(r => r.period === 'post_release');
  const pre = preRows.length
    ? { stats: computeStats(preRows), ...computeBinsFromRaw(preRows, avgGross), dateRange: getDateRange(preRows) }
    : null;
  const post = postRows.length
    ? { stats: computeStats(postRows), ...computeBinsFromRaw(postRows, avgGross), dateRange: getDateRange(postRows) }
    : null;
  return { pre, post, chartData: buildChartData(pre?.bins || [], post?.bins || []) };
}

function processBinned(rows) {
  function toNum(r) {
    return {
      bin_lower: Number(r.bin_lower),
      bin_label: r.bin_label,
      n_clickouts: Number(r.n_clickouts),
      n_converted: Number(r.n_converted),
      conversion_rate: Number(r.conversion_rate),
      baseline_rate: Number(r.baseline_rate),
      missed_conversions: Number(r.missed_conversions),
      missed_revenue: Number(r.missed_revenue),
    };
  }

  function makePeriod(binRows) {
    if (!binRows.length) return null;
    const bins = binRows.map(toNum).filter(b => b.bin_lower < LATENCY_CUTOFF_S).sort((a, b) => a.bin_lower - b.bin_lower);
    const totalN = bins.reduce((s, b) => s + b.n_clickouts, 0);
    const totalC = bins.reduce((s, b) => s + b.n_converted, 0);
    const blBins = bins.filter(b => b.bin_lower === 2 || b.bin_lower === 3);
    const blRate = blBins.length > 0
      ? blBins.reduce((s, b) => s + b.n_converted, 0) / blBins.reduce((s, b) => s + b.n_clickouts, 0)
      : bins[0]?.baseline_rate || 0;
    return {
      bins,
      baselineRate: blRate,
      stats: {
        totalClickouts: totalN,
        overallConversionRate: totalN > 0 ? totalC / totalN : 0,
        medianLatencyS: null,
        meanLatencyS: null,
        p75LatencyS: null,
        avgGross: Number(rows.find(r => r.avg_gross)?.avg_gross) || 0,
      },
      dateRange: null,
    };
  }

  const pre = makePeriod(rows.filter(r => r.period === 'pre_release'));
  const post = makePeriod(rows.filter(r => r.period === 'post_release'));
  return { pre, post, chartData: buildChartData(pre?.bins || [], post?.bins || []) };
}

export function parseAndProcess(text) {
  const trimmed = text.trim();
  const raw = trimmed.startsWith('[')
    ? JSON.parse(trimmed)
    : trimmed.split('\n').filter(Boolean).map(line => JSON.parse(line));
  const isBinned = 'n_clickouts' in raw[0];
  return isBinned ? processBinned(raw) : processRaw(raw);
}

// --- Sample data (deterministic) ---
function makeSampleRows() {
  const AVG_GROSS = 245.50;
  const rows = [];
  let id = 0;

  // [bin_lower, total_count, converted_count]
  const preBins = [
    [0, 8, 4], [1, 15, 8], [2, 22, 13], [3, 20, 12],
    [4, 18, 9], [5, 14, 6], [6, 10, 4], [7, 7, 2],
    [8, 5, 1], [9, 4, 1], [10, 6, 1],
  ];
  const postBins = [
    [0, 20, 12], [1, 30, 18], [2, 22, 13], [3, 15, 9],
    [4, 8, 4],  [5, 5, 2],   [6, 3, 1],   [7, 2, 0],
    [8, 2, 0],  [9, 1, 0],   [10, 2, 0],
  ];

  function addBin(lower, total, converted, period, baseTs) {
    for (let i = 0; i < total; i++) {
      id++;
      const ms = lower * 1000 + Math.floor((i / Math.max(total - 1, 1)) * 999);
      const ts = new Date(baseTs.getTime() + (i * 7200000) + (lower * 86400000));
      rows.push({
        enquiry_id: `${period}_${String(id).padStart(4, '0')}`,
        clickout_processing_ms: ms,
        clickout_processing_s: Number((ms / 1000).toFixed(3)),
        timestamp: ts.toISOString(),
        clickout_date: ts.toISOString().slice(0, 10),
        converted: i < converted ? 1 : 0,
        bin_lower_s: lower,
        bin_label: `${lower}–3${lower + 1}s`.replace('–3', '–'),
        period: period === 'pre' ? 'pre_release' : 'post_release',
        avg_gross: AVG_GROSS,
      });
    }
  }

  const preBase = new Date('2026-03-12T08:00:00Z');
  const postBase = new Date('2026-04-10T12:00:00Z');
  preBins.forEach(([l, t, c]) => addBin(l, t, c, 'pre', preBase));
  postBins.forEach(([l, t, c]) => addBin(l, t, c, 'post', postBase));
  return rows;
}

export const sampleData = JSON.stringify(makeSampleRows(), null, 2);
