import React, { useState, useRef, useCallback } from 'react';
import styled from 'styled-components';
import { theme } from '../theme';

const Wrap = styled.div`
  min-height: 100vh;
  background: ${theme.bg};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
`;

const Box = styled.div`
  background: ${theme.surface};
  border: 1px solid ${theme.border};
  border-radius: 12px;
  padding: 40px;
  max-width: 520px;
  width: 100%;
`;

const Title = styled.h1`
  margin: 0 0 8px;
  font-size: 22px;
  font-weight: 700;
  color: ${theme.text};
`;

const Subtitle = styled.p`
  margin: 0 0 24px;
  font-size: 14px;
  color: ${theme.textSecondary};
  line-height: 1.6;
`;

const DropZone = styled.div`
  border: 2px dashed ${p => p.$over ? theme.pre : theme.border};
  border-radius: 10px;
  padding: 48px 24px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
  background: ${p => p.$over ? theme.preLight : theme.bg};
  user-select: none;
`;

const DropIcon = styled.div`
  font-size: 32px;
  margin-bottom: 12px;
  opacity: ${p => p.$over ? 1 : 0.5};
`;

const DropLabel = styled.div`
  font-size: 15px;
  font-weight: 600;
  color: ${p => p.$over ? theme.pre : theme.text};
  margin-bottom: 6px;
`;

const DropSub = styled.div`
  font-size: 13px;
  color: ${theme.textSecondary};
`;

const HiddenInput = styled.input`
  display: none;
`;

const Hint = styled.div`
  margin-top: 20px;
  padding: 14px;
  background: ${theme.bg};
  border-radius: 8px;
  font-size: 12px;
  color: ${theme.textSecondary};
  line-height: 1.5;
`;

const ErrorMsg = styled.div`
  color: ${theme.danger};
  font-size: 13px;
  margin-top: 14px;
  padding: 10px 14px;
  background: #fff1f4;
  border-radius: 7px;
`;

export default function DataLoader({ onLoad }) {
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef();

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.name.endsWith('.json')) {
      setError('Please drop a .json file.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        onLoad(e.target.result);
      } catch (err) {
        setError(`Parse error: ${err.message}`);
      }
    };
    reader.readAsText(file);
  }, [onLoad]);

  function onDrop(e) {
    e.preventDefault();
    setOver(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function onDragOver(e) {
    e.preventDefault();
    setOver(true);
  }

  function onDragLeave() {
    setOver(false);
  }

  function onClick() {
    inputRef.current.click();
  }

  function onInputChange(e) {
    handleFile(e.target.files[0]);
    e.target.value = '';
  }

  return (
    <Wrap>
      <Box>
        <Title>Clickout Latency Dashboard</Title>
        <Subtitle>
          Drop the JSON export of <code>v_clickout_raw</code> or <code>v_clickout_binned</code> from
          BigQuery. The file must include a <code>period</code> column (<code>pre_release</code> /{' '}
          <code>post_release</code>).
        </Subtitle>

        <DropZone
          $over={over}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={onClick}
        >
          <DropIcon $over={over}>📂</DropIcon>
          <DropLabel $over={over}>{over ? 'Release to load' : 'Drop JSON file here'}</DropLabel>
          <DropSub>or click to browse</DropSub>
        </DropZone>

        <HiddenInput
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          onChange={onInputChange}
        />

        {error && <ErrorMsg>{error}</ErrorMsg>}

        <Hint>
          <strong>v_clickout_raw</strong> — one row per enquiry. Enables median / mean / P75 latency
          stats. Clickouts &gt;10 s are excluded.<br />
          <strong>v_clickout_binned</strong> — pre-aggregated by 1-second bin (latency percentiles not
          available). Bins &gt;10 s are excluded.
        </Hint>
      </Box>
    </Wrap>
  );
}
