import React from 'react';
import { Box, Text } from 'ink';
import { usePipelineStore } from '../stores/usePipelineStore.js';
import { theme } from '../theme/index.js';

export const Timeline: React.FC = () => {
  const timelineEvents = usePipelineStore((state) => state.timeline);

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    const h = d.getHours().toString().padStart(2, '0');
    const m = d.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text bold color="magenta">
        Timeline
      </Text>
      {timelineEvents.length === 0 ? (
        <Text dimColor>No events yet...</Text>
      ) : (
        timelineEvents.map((evt, i) => (
          <Box key={i}>
            <Box width={7}>
              <Text dimColor>{formatTime(evt.timestamp)}</Text>
            </Box>
            <Text>{evt.message}</Text>
          </Box>
        ))
      )}
    </Box>
  );
};
