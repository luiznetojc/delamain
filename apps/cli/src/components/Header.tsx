import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { theme } from '../theme/index.js';

export const Header: React.FC = () => {
  const projectName = usePipelineStore((state) => state.projectName);
  const workflowId = usePipelineStore((state) => state.workflowId);
  const provider = usePipelineStore((state) => state.provider);
  const branch = usePipelineStore((state) => state.branch);
  const startTime = usePipelineStore((state) => state.startTime);

  const formatTime = (start: number | null) => {
    if (!start) return '00:00';
    const diff = Math.floor((Date.now() - start) / 1000);
    const m = Math.floor(diff / 60).toString().padStart(2, '0');
    const s = (diff % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Auto-refresh time every second (handled by a simple interval hook in a real scenario, but for now we'll just display it)
  // To avoid flickering, it's better if time is updated via a small local state or relying on the overall tick
  const [timeStr, setTimeStr] = React.useState(formatTime(startTime));

  React.useEffect(() => {
    if (!startTime) return;
    const interval = setInterval(() => {
      setTimeStr(formatTime(startTime));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="cyan"
      paddingX={1}
      marginBottom={1}
    >
      <Box justifyContent="space-between">
        <Text bold>
          <Text color={theme.colors.primary}>Platform</Text> <Text dimColor>v1.0.0</Text>
        </Text>
        <Text color="cyan">{timeStr}</Text>
      </Box>
      <Box marginTop={1} justifyContent="space-between">
        <Box gap={2}>
          <Text>
            <Text dimColor>Project: </Text>
            <Text bold>{projectName}</Text>
          </Text>
          <Text>
            <Text dimColor>Workflow: </Text>
            <Text bold>{workflowId}</Text>
          </Text>
        </Box>
        <Box gap={2}>
          <Text>
            <Text dimColor>Branch: </Text>
            <Text color="magenta">{branch}</Text>
          </Text>
          <Text>
            <Text dimColor>Provider: </Text>
            <Text color="green">{provider}</Text>
          </Text>
        </Box>
      </Box>
    </Box>
  );
};
