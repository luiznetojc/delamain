import React from 'react';
import { render } from 'ink';
import { Dashboard, DashboardProps } from './Dashboard';

export * from './Dashboard';

export function renderDashboard(props: DashboardProps) {
  return render(React.createElement(Dashboard, props));
}
