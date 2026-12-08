import React from 'react';
import { Text, Box } from 'ink';
import { theme } from '../theme/index.js';

interface BadgeProps {
  status: 'SUCCESS' | 'ERROR' | 'WARNING' | 'INFO' | 'RUNNING' | 'PENDING' | 'COMPLETED' | 'FAILED';
  label?: string;
}

export const Badge: React.FC<BadgeProps> = ({ status, label }) => {
  const getBadgeStyle = () => {
    switch (status) {
      case 'SUCCESS':
      case 'COMPLETED':
        return { icon: theme.icons.success, color: 'green' };
      case 'ERROR':
      case 'FAILED':
        return { icon: theme.icons.error, color: 'red' };
      case 'WARNING':
        return { icon: theme.icons.warning, color: 'yellow' };
      case 'INFO':
        return { icon: theme.icons.info, color: 'blue' };
      case 'RUNNING':
        return { icon: theme.icons.running, color: 'cyan' };
      case 'PENDING':
        return { icon: theme.icons.pending, color: 'gray' };
      default:
        return { icon: theme.icons.info, color: 'white' };
    }
  };

  const { icon, color } = getBadgeStyle();

  return (
    <Box>
      <Text color={color}>{icon} </Text>
      {label && <Text color={color}>{label}</Text>}
    </Box>
  );
};
