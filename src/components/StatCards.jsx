import React from 'react';
import styled from 'styled-components';
import { theme } from '../theme';

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 14px;
`;

const Card = styled.div`
  background: ${theme.surface};
  border: 1px solid ${theme.border};
  border-radius: 10px;
  padding: 18px 20px;
`;

const Label = styled.div`
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${theme.textSecondary};
  margin-bottom: 14px;
`;

const PeriodRow = styled.div`
  margin-bottom: 8px;
`;

const PeriodLabel = styled.div`
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: ${p => p.$color};
  margin-bottom: 2px;
`;

const Value = styled.div`
  font-size: 22px;
  font-weight: 700;
  color: ${p => p.$color};
  line-height: 1;
`;

const DeltaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid ${theme.border};
`;

const DeltaVal = styled.span`
  font-size: 13px;
  font-weight: 600;
  color: ${p => p.$color};
`;

const DeltaNote = styled.span`
  font-size: 11px;
  color: ${theme.textSecondary};
`;

function fmt(v, type) {
  if (v == null) return '–';
  if (type === 'pct') return `${(v * 100).toFixed(1)}%`;
  if (type === 'sec') return `${v.toFixed(2)}s`;
  return v.toLocaleString();
}

function Delta({ pre, post, type, lowerIsBetter }) {
  if (pre == null || post == null) return null;
  const delta = post - pre;
  if (Math.abs(delta) < 1e-6) return null;
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  const color = improved ? theme.success : theme.danger;
  const arrow = delta > 0 ? '↑' : '↓';
  return (
    <DeltaRow>
      <DeltaVal $color={color}>{arrow} {delta > 0 ? '+' : ''}{fmt(delta, type)}</DeltaVal>
      <DeltaNote>vs pre</DeltaNote>
    </DeltaRow>
  );
}

function StatCard({ label, pre, post, type, lowerIsBetter, showDelta = true }) {
  return (
    <Card>
      <Label>{label}</Label>
      <PeriodRow>
        <PeriodLabel $color={theme.pre}>Pre</PeriodLabel>
        <Value $color={theme.pre}>{fmt(pre, type)}</Value>
      </PeriodRow>
      <PeriodRow>
        <PeriodLabel $color={theme.post}>Post</PeriodLabel>
        <Value $color={theme.post}>{fmt(post, type)}</Value>
      </PeriodRow>
        {showDelta ? <Delta pre={pre} post={post} type={type} lowerIsBetter={lowerIsBetter} /> : null}
    </Card>
  );
}

export default function StatCards({ pre, post }) {
  const ps = pre?.stats;
  const po = post?.stats;
  return (
    <Grid>
      <StatCard label="Total Clickouts"    pre={ps?.totalClickouts}       post={po?.totalClickouts}       type="int" lowerIsBetter={false} />
      <StatCard label="Conversion Rate"    pre={ps?.overallConversionRate} post={po?.overallConversionRate} type="pct" lowerIsBetter={false} />
      <StatCard label="Median Latency"     pre={ps?.medianLatencyS}        post={po?.medianLatencyS}        type="sec" lowerIsBetter={true}  />
      <StatCard label="Mean Latency"       pre={ps?.meanLatencyS}          post={po?.meanLatencyS}          type="sec" lowerIsBetter={true}  />
      <StatCard label="P75 Latency"        pre={ps?.p75LatencyS}           post={po?.p75LatencyS}           type="sec" lowerIsBetter={true}  />
    </Grid>
  );
}
