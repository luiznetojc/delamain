import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { Header } from '../components/index.js';
import { theme } from '../theme/index.js';

export const LogsScreen: React.FC = () => {
  const logs = usePipelineStore((state) => state.logs);

  const getLogColor = (level: string) => {
    switch (level) {
      case 'SUCCESS':
        return 'green';
      case 'ERROR':
        return 'red';
      case 'WARNING':
        return 'yellow';
      case 'DEBUG':
        return 'gray';
      case 'TRACE':
        return 'gray';
      default:
        return 'blue'; // INFO
    }
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
  };

  return (
    <Box flexDirection="column" padding={1}>
      <Header />
      <Box marginTop={1} flexDirection="column">
        <Text bold color="cyan">
          System Logs ({logs.length})
        </Text>
        <Box flexDirection="column" marginTop={1}>
          {logs.map((log, i) => (
            <Box key={i}>
              <Box width={10}>
                <Text dimColor>{formatTime(log.timestamp)}</Text>
              </Box>
              <Box width={10}>
                <Text bold color={getLogColor(log.level)}>
                  {log.level}
                </Text>
              </Box>
              <Text>{log.message}</Text>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};
