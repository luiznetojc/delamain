import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { Badge, Header } from '../components/index.js';

export const TasksScreen: React.FC = () => {
  const tasksObj = usePipelineStore((state) => state.tasks);
  const tasks = Object.values(tasksObj);

  return (
    <Box flexDirection="column" padding={1}>
      <Header />
      <Box marginTop={1} flexDirection="column">
        <Text bold color="cyan">
          All Tasks ({tasks.length})
        </Text>
        <Box flexDirection="column" marginTop={1}>
          {tasks.map((task) => (
            <Box key={task.taskId} marginBottom={1}>
              <Box width={10}>
                <Text dimColor>{task.taskId.substring(0, 8)}</Text>
              </Box>
              <Box width={15}>
                <Badge status={task.status} label={task.status} />
              </Box>
              <Box width={15}>
                <Text>{task.agentType}</Text>
              </Box>
              <Box flexGrow={1}>
                <Text>{task.title}</Text>
              </Box>
              <Box width={10}>
                <Text dimColor>
                  {task.durationMs ? `${(task.durationMs / 1000).toFixed(1)}s` : '-'}
                </Text>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};
