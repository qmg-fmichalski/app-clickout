import React from 'react';
import styled from 'styled-components';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { theme } from '../theme';

const Title = styled.h3`
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 600;
  color: ${theme.text};
`;

function makeTooltip(preAvgGross, postAvgGross) {
  return function CustomTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    const preMissed = payload.find(p => p.dataKey === 'pre_missed')?.value;
    const postMissed = payload.find(p => p.dataKey === 'post_missed')?.value;
    const preRev = preMissed != null ? preMissed * preAvgGross : null;
    const postRev = postMissed != null ? postMissed * postAvgGross : null;
    return (
      <div style={{
        background: theme.surface,
        border: `1px solid ${theme.border}`,
        borderRadius: 8,
        padding: '10px 14px',
        fontSize: 13,
        minWidth: 200,
      }}>
        <div style={{ fontWeight: 600, marginBottom: 8, color: theme.text }}>{label}</div>
        {preMissed != null && (
          <div style={{ color: theme.pre, marginBottom: 3 }}>
            Pre: {preMissed.toFixed(2)} missed
            {preRev != null ? ` · £${preRev.toFixed(0)} est. loss` : ''}
          </div>
        )}
        {postMissed != null && (
          <div style={{ color: theme.post }}>
            Post: {postMissed.toFixed(2)} missed
            {postRev != null ? ` · £${postRev.toFixed(0)} est. loss` : ''}
          </div>
        )}
      </div>
    );
  };
}

export default function MissedConversionsChart({ chartData, pre, post }) {
  const preAvgGross = pre?.stats?.avgGross || 0;
  const postAvgGross = post?.stats?.avgGross || 0;

  const binData = chartData.filter(d => (d.pre_missed != null && d.pre_missed > 0) || (d.post_missed != null && d.post_missed > 0));

  const totalPre = chartData.reduce((s, d) => s + (d.pre_missed || 0), 0);
  const totalPost = chartData.reduce((s, d) => s + (d.post_missed || 0), 0);

  const data = [
    ...binData,
    { bin_label: 'Total', pre_missed: totalPre || null, post_missed: totalPost || null },
  ];

  const CustomTooltip = makeTooltip(preAvgGross, postAvgGross);

  return (
    <div>
      <Title>Missed Conversions by Clickout Time</Title>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 45 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
          <XAxis
            dataKey="bin_label"
            tick={{ fontSize: 11 }}
            angle={-45}
            textAnchor="end"
            interval={0}
            height={60}
          />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: 8, fontSize: 12 }} />
          <Bar dataKey="pre_missed"  name="Pre-release"  fill={theme.pre}  opacity={0.8} radius={[3, 3, 0, 0]} />
          <Bar dataKey="post_missed" name="Post-release" fill={theme.post} opacity={0.8} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      {(totalPre > 0 || totalPost > 0) && (
        <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 6 }}>
          Estimated total annual loss (pre): £{(totalPre * preAvgGross).toFixed(0)}
          {totalPost > 0 && ` · (post): £${(totalPost * postAvgGross).toFixed(0)}`}
          {totalPre > 0 && totalPost < totalPre && (
            <span style={{ color: theme.success, fontWeight: 600 }}>
              {' '}· Saved £{((totalPre - totalPost) * preAvgGross).toFixed(0)} vs baseline
            </span>
          )}
        </div>
      )}
    </div>
  );
}
