import React from 'react';
import { Box } from 'ink';
import { Header, ProgressBar, Timeline } from '../components/index.js';
import { MetricsCards, QueuePanel, AgentTable } from '../widgets/index.js';
import { usePipelineStore } from '../stores/usePipelineStore.js';

export const DashboardScreen: React.FC = () => {
  const status = usePipelineStore((state) => state.status);
  const tasksObj = usePipelineStore((state) => state.tasks);
  const tasks = Object.values(tasksObj);

  const totalTasks = tasks.length || 1;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const progressPercent = (completedTasks / totalTasks) * 100;

  return (
    <Box flexDirection="column" padding={1}>
      <Header />
      <MetricsCards />

      <Box marginTop={1}>
        <ProgressBar
          percent={status === 'SUCCESS' ? 100 : progressPercent}
          label="Overall Progress"
        />
      </Box>

      <Box flexDirection="row" marginTop={1} gap={2}>
        <Box flexDirection="column" flexGrow={1} width="50%">
          <AgentTable />
          <QueuePanel />
        </Box>
        <Box flexDirection="column" width="50%">
          <Timeline />
        </Box>
      </Box>
    </Box>
  );
};
