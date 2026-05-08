import React from 'react';
import styled from 'styled-components';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { theme } from '../theme';

const Title = styled.h3`
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 600;
  color: ${theme.text};
`;

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const get = key => payload.find(p => p.dataKey === key)?.value;
  const preN = get('pre_n');
  const postN = get('post_n');
  const preRate = get('pre_rate');
  const postRate = get('post_rate');
  return (
    <div style={{
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: 13,
      minWidth: 180,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 8, color: theme.text }}>{label}</div>
      <div style={{ color: theme.pre, marginBottom: 3 }}>
        Pre: {preN != null ? preN.toLocaleString() : '–'} clicks
        {preRate != null ? ` · ${(preRate * 100).toFixed(1)}% conv.` : ''}
      </div>
      <div style={{ color: theme.post }}>
        Post: {postN != null ? postN.toLocaleString() : '–'} clicks
        {postRate != null ? ` · ${(postRate * 100).toFixed(1)}% conv.` : ''}
      </div>
    </div>
  );
}

export default function ConversionChart({ chartData, pre, post }) {
  const preBaseline = pre?.baselineRate;
  const postBaseline = post?.baselineRate;

  return (
    <div>
      <Title>Conversion Rate and Traffic by Clickout Time</Title>
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 55, left: 0, bottom: 45 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
          <XAxis
            dataKey="bin_label"
            tick={{ fontSize: 11 }}
            angle={-45}
            textAnchor="end"
            interval={0}
            height={60}
          />
          <YAxis
            yAxisId="rate"
            domain={[0, 1]}
            tickFormatter={v => `${Math.round(v * 100)}%`}
            tick={{ fontSize: 11 }}
            width={46}
            label={{ value: 'Conv. rate', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: 11, fill: theme.textSecondary } }}
          />
          <YAxis
            yAxisId="traffic"
            orientation="right"
            tick={{ fontSize: 11 }}
            width={42}
            label={{ value: 'Clickouts', angle: 90, position: 'insideRight', offset: 10, style: { fontSize: 11, fill: theme.textSecondary } }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="top" wrapperStyle={{ paddingBottom: 8, fontSize: 12 }} />

          <Bar yAxisId="traffic" dataKey="pre_n"  name="Pre traffic"  fill={theme.pre}  opacity={0.22} barSize={12} />
          <Bar yAxisId="traffic" dataKey="post_n" name="Post traffic" fill={theme.post} opacity={0.22} barSize={12} />

          {preBaseline != null && (
            <ReferenceLine
              yAxisId="rate"
              y={preBaseline}
              stroke={theme.pre}
              strokeDasharray="6 4"
              strokeWidth={1.5}
              label={{ value: `Pre baseline ${(preBaseline * 100).toFixed(1)}%`, position: 'insideTopLeft', fontSize: 10, fill: theme.pre }}
            />
          )}
          {postBaseline != null && postBaseline !== preBaseline && (
            <ReferenceLine
              yAxisId="rate"
              y={postBaseline}
              stroke={theme.post}
              strokeDasharray="6 4"
              strokeWidth={1.5}
              label={{ value: `Post baseline ${(postBaseline * 100).toFixed(1)}%`, position: 'insideTopRight', fontSize: 10, fill: theme.post }}
            />
          )}

          <Line
            yAxisId="rate"
            dataKey="pre_rate"
            name="Pre conv. rate"
            stroke={theme.pre}
            strokeWidth={2}
            dot={{ r: 3, fill: theme.pre, strokeWidth: 0 }}
            connectNulls
          />
          <Line
            yAxisId="rate"
            dataKey="post_rate"
            name="Post conv. rate"
            stroke={theme.post}
            strokeWidth={2}
            dot={{ r: 3, fill: theme.post, strokeWidth: 0 }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
