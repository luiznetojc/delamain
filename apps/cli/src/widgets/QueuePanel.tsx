import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { Badge } from '../components/index.js';

export const QueuePanel: React.FC = () => {
  const tasksObj = usePipelineStore((state) => state.tasks);
  const tasks = Object.values(tasksObj);

  if (tasks.length === 0) {
    return null;
  }

  // Sort by timestamp
  const sortedTasks = [...tasks].sort((a, b) => a.timestamp - b.timestamp);
  // Show at most 5 tasks to save terminal space
  const visibleTasks = sortedTasks.slice(0, 5);
  const hiddenCount = Math.max(0, sortedTasks.length - 5);

  return (
    <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="single" borderColor="dim">
      <Box marginBottom={1}>
        <Text bold>Task Queue</Text>
      </Box>
      {visibleTasks.map((task) => (
        <Box key={task.taskId} marginBottom={0}>
          <Box width={15}>
            <Badge status={task.status} label={task.agentType} />
          </Box>
          <Text>{task.title}</Text>
        </Box>
      ))}
      {hiddenCount > 0 && (
        <Box marginTop={1}>
          <Text dimColor>...and {hiddenCount} more tasks</Text>
        </Box>
      )}
    </Box>
  );
};
