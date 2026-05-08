import React, { useState } from 'react';
import styled from 'styled-components';
import { theme } from './theme';
import { parseAndProcess } from './utils/dataProcessing';
import DataLoader from './components/DataLoader';
import StatCards from './components/StatCards';
import ConversionChart from './components/ConversionChart';
import ComparisonTable from './components/ComparisonTable';
import TrafficShiftChart from './components/TrafficShiftChart';

const Page = styled.div`
  min-height: 100vh;
  background: ${theme.bg};
  padding-bottom: 60px;
`;

const Header = styled.div`
  background: ${theme.surface};
  border-bottom: 1px solid ${theme.border};
  padding: 14px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const AppTitle = styled.h1`
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: ${theme.text};
`;

const AppSubtitle = styled.div`
  font-size: 12px;
  color: ${theme.textSecondary};
  margin-top: 2px;
`;

const ClearBtn = styled.button`
  padding: 7px 16px;
  border-radius: 7px;
  border: 1px solid ${theme.border};
  background: transparent;
  font-size: 13px;
  color: ${theme.textSecondary};
  cursor: pointer;
  &:hover { background: ${theme.bg}; }
`;

const Body = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px 32px;
`;

const PeriodBar = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
`;

const Badge = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  background: ${p => p.$bg};
  border-radius: 8px;
  font-size: 12px;
`;

const Dot = styled.div`
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: ${p => p.$color};
  flex-shrink: 0;
`;

const BadgeName = styled.span`
  font-weight: 700;
  color: ${p => p.$color};
`;

const BadgeSub = styled.span`
  color: ${theme.textSecondary};
`;

const Section = styled.div`
  background: ${theme.surface};
  border: 1px solid ${theme.border};
  border-radius: 10px;
  padding: 22px 24px;
  margin-bottom: 18px;
`;

const SectionTitle = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: ${theme.textSecondary};
  margin-bottom: 16px;
`;

function periodLabel(period, name) {
  if (!period) return null;
  const { stats, dateRange } = period;
  const range = dateRange ? `${dateRange.min} – ${dateRange.max}` : null;
  const count = stats?.totalClickouts != null ? `${stats.totalClickouts.toLocaleString()} clickouts` : '';
  return range ? `${range} · ${count}` : count;
}

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  function handleLoad(text) {
    try {
      setError('');
      setData(parseAndProcess(text));
    } catch (e) {
      throw e;
    }
  }

  if (!data) return <DataLoader onLoad={handleLoad} />;

  const { pre, post, chartData } = data;

  return (
    <Page>
      <Header>
        <div>
          <AppTitle>Clickout Latency Dashboard</AppTitle>
          <AppSubtitle>Pre vs post-release · Release cutoff: 2026-04-09 10:30 UTC</AppSubtitle>
        </div>
        <ClearBtn onClick={() => setData(null)}>← Clear data</ClearBtn>
      </Header>

      <Body>
        <PeriodBar>
          {pre && (
            <Badge $bg={theme.preLight}>
              <Dot $color={theme.pre} />
              <BadgeName $color={theme.pre}>Pre-release</BadgeName>
              <BadgeSub>{periodLabel(pre)}</BadgeSub>
            </Badge>
          )}
          {post && (
            <Badge $bg={theme.postLight}>
              <Dot $color={theme.post} />
              <BadgeName $color={theme.post}>Post-release</BadgeName>
              <BadgeSub>{periodLabel(post)}</BadgeSub>
            </Badge>
          )}
        </PeriodBar>

        <Section>
          <SectionTitle>Summary</SectionTitle>
          <StatCards pre={pre} post={post} showDelta={false}/>
        </Section>

        <Section>
          <ConversionChart chartData={chartData} pre={pre} post={post} />
        </Section>

        <Section>
          <TrafficShiftChart chartData={chartData} pre={pre} post={post} />
        </Section>

        <Section>
          <ComparisonTable pre={pre} post={post} />
        </Section>
      </Body>
    </Page>
  );
}
