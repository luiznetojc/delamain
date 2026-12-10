import React from 'react';

// In a real application, these would be fetched from the backend/API
const mockCapabilitiesData = {
  loadedSkills: ['backend-node', 'jwt', 'testing', 'clean-architecture', 'security'],
  activeMCPs: ['filesystem', 'git', 'postgres'],
  avgResolutionTimeMs: 45,
  usageByProject: [
    { project: 'api-service', count: 120 },
    { project: 'web-frontend', count: 85 }
  ],
  usageByAgent: [
    { agent: 'Developer', count: 150 },
    { agent: 'Reviewer', count: 55 }
  ]
};

export const CapabilitiesDashboard: React.FC = () => {
  return (
    <div className="capabilities-dashboard" style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h2>Capabilities Resolver Dashboard</h2>
      
      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
        <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', flex: 1 }}>
          <h3>Loaded Skills ({mockCapabilitiesData.loadedSkills.length})</h3>
          <ul>
            {mockCapabilitiesData.loadedSkills.map(s => <li key={s}>{s}</li>)}
          </ul>
        </div>

        <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', flex: 1 }}>
          <h3>Active MCPs ({mockCapabilitiesData.activeMCPs.length})</h3>
          <ul>
            {mockCapabilitiesData.activeMCPs.map(m => <li key={m}>{m}</li>)}
          </ul>
        </div>

        <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', flex: 1, backgroundColor: '#f0f8ff' }}>
          <h3>Avg Resolution Time</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{mockCapabilitiesData.avgResolutionTimeMs} ms</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', flex: 1 }}>
          <h3>Usage by Project</h3>
          <ul>
            {mockCapabilitiesData.usageByProject.map(u => <li key={u.project}>{u.project}: {u.count}</li>)}
          </ul>
        </div>

        <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', flex: 1 }}>
          <h3>Usage by Agent</h3>
          <ul>
            {mockCapabilitiesData.usageByAgent.map(u => <li key={u.agent}>{u.agent}: {u.count}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
};
