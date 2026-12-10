import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { Badge, Spinner } from '../components/index.js';
import { theme } from '../theme/index.js';

export const AgentTable: React.FC = () => {
  const agentsObj = usePipelineStore((state) => state.agents);
  const agents = Object.values(agentsObj);

  if (agents.length === 0) {
    return null;
  }

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text bold color="cyan">
        Active Agents
      </Text>
      <Box marginTop={1} flexDirection="column">
        {agents.map((agent) => (
          <Box key={agent.agentId} marginBottom={1}>
            <Box width={15}>
              <Text bold>{agent.type}</Text>
            </Box>
            <Box width={15}>
              {agent.status === 'RUNNING' ? (
                <Spinner label="Running" color={theme.colors.primary} />
              ) : (
                <Badge status="SUCCESS" label="Finished" />
              )}
            </Box>
            <Box width={15}>
              <Text dimColor>{agent.provider}</Text>
            </Box>
            <Box>
              <Text dimColor>Tasks: {agent.taskCount || 0}</Text>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
