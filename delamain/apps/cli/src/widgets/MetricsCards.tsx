import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';

export const MetricsCards: React.FC = () => {
  const tokens = usePipelineStore((state) => state.totalTokens);
  const cost = usePipelineStore((state) => state.estimatedCost);
  const memory = usePipelineStore((state) => state.memoryUsage);

  const formatTokens = (t: number) => {
    if (t > 1000000) return (t / 1000000).toFixed(2) + 'M';
    if (t > 1000) return (t / 1000).toFixed(1) + 'k';
    return t.toString();
  };

  return (
    <Box flexDirection="row" justifyContent="space-between" marginTop={1}>
      <Box borderStyle="round" borderColor="dim" paddingX={2} width="30%">
        <Box flexDirection="column" alignItems="center">
          <Text dimColor>Tokens</Text>
          <Text bold color="cyan">
            {formatTokens(tokens)}
          </Text>
        </Box>
      </Box>
      <Box borderStyle="round" borderColor="dim" paddingX={2} width="30%">
        <Box flexDirection="column" alignItems="center">
          <Text dimColor>Estimated Cost</Text>
          <Text bold color="green">
            ${cost.toFixed(4)}
          </Text>
        </Box>
      </Box>
      <Box borderStyle="round" borderColor="dim" paddingX={2} width="30%">
        <Box flexDirection="column" alignItems="center">
          <Text dimColor>Memory</Text>
          <Text bold color="magenta">
            {memory} MB
          </Text>
        </Box>
      </Box>
    </Box>
  );
};
