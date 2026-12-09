import React, { useState, useEffect } from 'react';
import { Text } from 'ink';
import { theme } from '../theme/index.js';

interface SpinnerProps {
  label?: string;
  color?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  label,
  color = theme.colors.primary,
}) => {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % theme.spinner.frames.length);
    }, theme.spinner.interval);

    return () => clearInterval(timer);
  }, []);

  const frame = theme.spinner.frames[frameIndex];

  return (
    <Text>
      <Text color={color}>{frame}</Text> {label && <Text dimColor>{label}</Text>}
    </Text>
  );
};
