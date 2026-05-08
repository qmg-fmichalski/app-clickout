import React from 'react';
import styled from 'styled-components';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts';
import { theme } from '../theme';

const Title = styled.h3`
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: ${theme.text};
`;

const SubLabel = styled.div`
  font-size: 12px;
  color: ${theme.textSecondary};
  margin-bottom: 14px;
`;

const Divider = styled.div`
  margin: 20px 0 16px;
  border-top: 1px solid ${theme.border};
`;

const DeltaTitle = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: ${theme.text};
  margin-bottom: 4px;
`;

const DeltaSubLabel = styled.div`
  font-size: 12px;
  color: ${theme.textSecondary};
  margin-bottom: 14px;
`;

const LegendRow = styled.div`
  display: flex;
  gap: 16px;
  margin-top: 8px;
  font-size: 11px;
  color: ${theme.textSecondary};
`;

const LegendDot = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: ${p => p.$color};
  margin-right: 5px;
  vertical-align: middle;
`;

const xAxisProps = {
  tick: { fontSize: 11 },
  angle: -45,
  textAnchor: 'end',
  interval: 0,
  height: 55,
};

const margin = { top: 5, right: 20, left: 0, bottom: 45 };

function DistributionTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const pre = payload.find(p => p.dataKey === 'pre_share')?.value;
  const post = payload.find(p => p.dataKey === 'post_share')?.value;
  return (
    <div style={{
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: 13,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 8 }}>{label}</div>
      {pre != null && <div style={{ color: theme.pre }}>Pre: {pre.toFixed(1)}% of traffic</div>}
      {post != null && <div style={{ color: theme.post }}>Post: {post.toFixed(1)}% of traffic</div>}
    </div>
  );
}

function DeltaTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.value;
  if (d == null) return null;
  const binLower = payload[0]?.payload?.bin_lower;
  const isFast = binLower < 4;
  const improved = isFast ? d > 0 : d < 0;
  return (
    <div style={{
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: 13,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ color: d > 0 ? theme.post : theme.pre }}>
        {d > 0 ? '+' : ''}{d.toFixed(2)} pp
      </div>
      <div style={{ fontSize: 12, color: improved ? theme.success : theme.danger, marginTop: 4 }}>
        {improved ? '✓ improvement' : '✗ regression'}
      </div>
    </div>
  );
}

export default function TrafficShiftChart({ chartData, pre, post }) {
  const totalPre = pre?.stats?.totalClickouts || 1;
  const totalPost = post?.stats?.totalClickouts || 1;

  const data = chartData.map(d => ({
    bin_label: d.bin_label,
    bin_lower: d.bin_lower,
    pre_share: d.pre_n != null ? Number(((d.pre_n / totalPre) * 100).toFixed(2)) : null,
    post_share: d.post_n != null ? Number(((d.post_n / totalPost) * 100).toFixed(2)) : null,
    delta: (d.pre_n != null && d.post_n != null)
      ? Number((((d.post_n / totalPost) - (d.pre_n / totalPre)) * 100).toFixed(2))
      : null,
  }));

  const deltaData = data.filter(d => d.delta != null);

  // Fast bin (<4s): positive delta = good (traffic moved here, teal)
  // Slow bin (>=4s): negative delta = good (traffic left here, teal)
  function deltaColor(d) {
    const isFast = d.bin_lower < 4;
    return (isFast ? d.delta > 0 : d.delta < 0) ? theme.post : theme.danger;
  }

  return (
    <div>
      <Title>Traffic Distribution Shift</Title>
      <SubLabel>Normalised share of total clickouts per bin — comparable across periods regardless of sample size</SubLabel>

      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
          <XAxis dataKey="bin_label" {...xAxisProps} />
          <YAxis
            tickFormatter={v => `${v}%`}
            tick={{ fontSize: 11 }}
            width={42}
          />
          <Tooltip content={<DistributionTooltip />} />
          <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: 8, fontSize: 12 }} />
          <Bar dataKey="pre_share"  name="Pre-release %"  fill={theme.pre}  opacity={0.75} radius={[3, 3, 0, 0]} />
          <Bar dataKey="post_share" name="Post-release %" fill={theme.post} opacity={0.75} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      <Divider />

      <DeltaTitle>Distribution shift (post − pre)</DeltaTitle>
      <DeltaSubLabel>
        Positive = more traffic in this bin post-release. Fast bins (&lt;4 s): positive is good. Slow bins (≥4 s): negative is good.
      </DeltaSubLabel>

      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={deltaData} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
          <XAxis dataKey="bin_label" {...xAxisProps} />
          <YAxis
            tickFormatter={v => `${v > 0 ? '+' : ''}${v.toFixed(1)}pp`}
            tick={{ fontSize: 11 }}
            width={52}
          />
          <ReferenceLine y={0} stroke={theme.text} strokeOpacity={0.25} />
          <Tooltip content={<DeltaTooltip />} />
          <Bar dataKey="delta" name="Shift (pp)" radius={[3, 3, 0, 0]}>
            {deltaData.map((d, i) => (
              <Cell key={i} fill={deltaColor(d)} opacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <LegendRow>
        <span><LegendDot $color={theme.post} />Improvement (traffic to faster / away from slower bins)</span>
        <span><LegendDot $color={theme.danger} />Regression</span>
      </LegendRow>
    </div>
  );
}
