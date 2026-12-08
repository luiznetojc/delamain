import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { Header } from '../components/index.js';
import { AgentTable } from '../widgets/index.js';

export const AgentsScreen: React.FC = () => {
  const agentsObj = usePipelineStore((state) => state.agents);
  const agents = Object.values(agentsObj);

  return (
    <Box flexDirection="column" padding={1}>
      <Header />
      <Box marginTop={1} flexDirection="column">
        <Text bold color="cyan">
          All Agents ({agents.length})
        </Text>
        <AgentTable />
      </Box>
    </Box>
  );
};
