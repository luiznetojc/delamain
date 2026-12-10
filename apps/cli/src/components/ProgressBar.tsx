import React from 'react';
import { Text, Box } from 'ink';
import { theme } from '../theme/index.js';

interface ProgressBarProps {
  percent: number; // 0 to 100
  width?: number;
  label?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  width = 40,
  label,
}) => {
  const p = Math.max(0, Math.min(100, percent));
  const completeLength = Math.round((width * p) / 100);
  const incompleteLength = width - completeLength;

  const completeStr = theme.progress.completeChar.repeat(completeLength);
  const incompleteStr = theme.progress.incompleteChar.repeat(incompleteLength);

  return (
    <Box flexDirection="row" alignItems="center">
      {label && (
        <Box width={15} marginRight={1}>
          <Text>{label}</Text>
        </Box>
      )}
      <Text>
        <Text color="cyan">{completeStr}</Text>
        <Text dimColor>{incompleteStr}</Text>
      </Text>
      <Box marginLeft={2} width={5}>
        <Text dimColor>{Math.round(p)}%</Text>
      </Box>
    </Box>
  );
};
