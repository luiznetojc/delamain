import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';

export interface DashboardProps {
  runner: any; // TaskRunner instance passed from CLI
}

export const Dashboard: React.FC<DashboardProps> = ({ runner }) => {
  const { exit } = useApp();
  const [taskTitle, setTaskTitle] = useState<string>('Searching backlog...');
  const [taskStatus, setTaskStatus] = useState<'idle' | 'running' | 'done' | 'failed'>('idle');
  const [outputLog, setOutputLog] = useState<string>('');

  useEffect(() => {
    async function runTasks() {
      try {
        setTaskStatus('running');
        const hasTask = await runner.runNext((chunk: string) => {
          setOutputLog(prev => (prev + chunk).slice(-2000)); // Keep last 2000 chars to avoid memory bloat
        });

        if (!hasTask) {
          setTaskTitle('No tasks in backlog.');
          setTaskStatus('done');
        } else {
          setTaskTitle('Task completed.');
          setTaskStatus('done');
        }
      } catch (err: any) {
        setTaskStatus('failed');
        setOutputLog(prev => prev + `\n\n[ERROR]: ${err.message}`);
      } finally {
        setTimeout(exit, 2000); // Wait a bit before exiting so user can read
      }
    }
    runTasks();
  }, [runner, exit]);

  return (
    <Box flexDirection="column" padding={1}>
      <Box borderStyle="round" borderColor="cyan" padding={1} flexDirection="column">
        <Text bold color="cyan">Delamain Execution Dashboard</Text>
        <Box marginTop={1}>
          <Text>Current Task: </Text>
          <Text color="green">{taskTitle}</Text>
        </Box>
        <Box>
          <Text>Status: </Text>
          <Text color={taskStatus === 'running' ? 'yellow' : taskStatus === 'done' ? 'green' : taskStatus === 'failed' ? 'red' : 'white'}>
            {taskStatus.toUpperCase()}
          </Text>
        </Box>
      </Box>

      <Box borderStyle="single" borderColor="gray" padding={1} flexDirection="column" marginTop={1}>
        <Text bold>Live Output:</Text>
        <Box marginTop={1}>
          <Text dimColor>{outputLog || 'Waiting for output...'}</Text>
        </Box>
      </Box>
    </Box>
  );
};
