import React, { useState } from 'react';
import styled from 'styled-components';
import { theme } from '../theme';

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: ${theme.text};
`;

const ToggleBtn = styled.button`
  padding: 4px 14px;
  border-radius: 6px;
  border: 1px solid ${theme.border};
  background: transparent;
  font-size: 12px;
  color: ${theme.textSecondary};
  cursor: pointer;
  &:hover { background: ${theme.bg}; }
`;

const Wrap = styled.div`
  overflow-x: auto;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
`;

const Th = styled.th`
  padding: 8px 12px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: ${p => p.$color || theme.textSecondary};
  border-bottom: 2px solid ${theme.border};
  text-align: right;
  white-space: nowrap;
  &:first-child { text-align: left; }
`;

const Td = styled.td`
  padding: 7px 12px;
  color: ${theme.text};
  border-bottom: 1px solid ${theme.border};
  text-align: right;
  white-space: nowrap;
  &:first-child { text-align: left; font-weight: 600; }
`;

const DeltaTd = styled(Td)`
  color: ${p => p.$color || theme.textSecondary};
  font-weight: ${p => p.$color ? 600 : 400};
`;

function pct(v) { return v != null ? `${(v * 100).toFixed(1)}%` : '–'; }
function n2(v) { return v != null ? v.toFixed(2) : '–'; }

export default function ComparisonTable({ pre, post }) {
  const [show, setShow] = useState(false);

  const allBins = new Map();
  pre?.bins?.forEach(b => allBins.set(b.bin_lower, b.bin_label));
  post?.bins?.forEach(b => allBins.set(b.bin_lower, b.bin_label));
  const sorted = [...allBins.entries()].sort((a, b) => a[0] - b[0]);

  const preMap = new Map(pre?.bins?.map(b => [b.bin_lower, b]) || []);
  const postMap = new Map(post?.bins?.map(b => [b.bin_lower, b]) || []);

  return (
    <div>
      <Header>
        <Title>Bin Detail</Title>
        <ToggleBtn onClick={() => setShow(s => !s)}>{show ? 'Hide' : 'Show'} table</ToggleBtn>
      </Header>
      {show && (
        <Wrap>
          <Table>
            <thead>
              <tr>
                <Th>Bin</Th>
                <Th $color={theme.pre}>Clicks</Th>
                <Th $color={theme.pre}>Conv.</Th>
                <Th $color={theme.pre}>Missed</Th>
                <Th $color={theme.post}>Clicks</Th>
                <Th $color={theme.post}>Conv.</Th>
                <Th $color={theme.post}>Missed</Th>
                <Th>Δ Conv.</Th>
              </tr>
              <tr>
                <Th style={{ color: theme.textSecondary, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}></Th>
                <Th style={{ color: theme.pre, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>pre</Th>
                <Th style={{ color: theme.pre, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>pre</Th>
                <Th style={{ color: theme.pre, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>pre</Th>
                <Th style={{ color: theme.post, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>post</Th>
                <Th style={{ color: theme.post, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>post</Th>
                <Th style={{ color: theme.post, fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>post</Th>
                <Th style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, paddingTop: 0 }}>post−pre</Th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(([lower, label]) => {
                const p = preMap.get(lower);
                const po = postMap.get(lower);
                const deltaRate = (p?.conversion_rate != null && po?.conversion_rate != null)
                  ? po.conversion_rate - p.conversion_rate
                  : null;
                const deltaColor = deltaRate == null ? null : deltaRate > 0.005 ? theme.success : deltaRate < -0.005 ? theme.danger : null;
                return (
                  <tr key={lower}>
                    <Td>{label}</Td>
                    <Td>{p?.n_clickouts ?? '–'}</Td>
                    <Td>{pct(p?.conversion_rate)}</Td>
                    <Td>{n2(p?.missed_conversions)}</Td>
                    <Td>{po?.n_clickouts ?? '–'}</Td>
                    <Td>{pct(po?.conversion_rate)}</Td>
                    <Td>{n2(po?.missed_conversions)}</Td>
                    <DeltaTd $color={deltaColor}>
                      {deltaRate != null ? `${deltaRate > 0 ? '+' : ''}${(deltaRate * 100).toFixed(1)}%` : '–'}
                    </DeltaTd>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Wrap>
      )}
    </div>
  );
}
