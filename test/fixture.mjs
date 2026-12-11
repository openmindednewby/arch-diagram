export const autoModel = () => ({
  regions: [
    { id: 'people', label: 'People', column: 0 },
    { id: 'core', label: 'Core services', column: 1, cols: 2 },
    { id: 'ext', label: 'Hosted providers', column: 2 },
    { id: 'future', label: 'Later', column: 1, order: 1, later: true },
  ],
  nodes: [
    { id: 'user', region: 'people', shape: 'actor', t: 'User', s: ['browser'] },
    { id: 'web', region: 'core', order: 0, t: 'Web app', s: ['static bundle'] },
    { id: 'api', region: 'core', order: 1, t: 'API', s: ['stateless'], count: 3 },
    { id: 'db', region: 'core', order: 2, t: 'Database', s: ['primary', 'replica', 'backups'] },
    { id: 'mail', region: 'ext', t: 'Email provider' },
    { id: 'queue', region: 'future', t: 'Queue', later: true },
  ],
  flows: [
    { id: 'A', name: 'Sign in', steps: [['user', 'web', 'Opens the app'], ['web', 'api', 'Posts credentials'], ['api', 'db', 'Reads the account']] },
    { id: 'B', name: 'Notify', dash: '8 5', steps: [['api', 'mail', 'Sends a message'], ['api', 'queue', 'Later: async']] },
  ],
});
