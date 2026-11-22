// Enforces the dependency rule of AGENTS.md: imports only point inward.
// domain <- application <- interface-adapters <- infrastructure
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'domain-is-pure',
      comment: 'AGENTS.md rule 1: the domain imports nothing outside src/domain, and no library.',
      severity: 'error',
      from: { path: '^src/domain/' },
      to: { pathNot: '^src/domain/' },
    },
    {
      name: 'application-depends-on-domain-only',
      comment: 'AGENTS.md rule 1: application imports only domain and application, and no library.',
      severity: 'error',
      from: { path: '^src/application/' },
      to: { pathNot: '^src/(domain|application)/' },
    },
    {
      name: 'adapters-do-not-know-infrastructure',
      comment: 'Interface adapters may use application and domain, never infrastructure.',
      severity: 'error',
      from: { path: '^src/interface-adapters/' },
      to: { path: '^src/infrastructure/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    // The Prisma client is generated code with its own internal cycles: check imports into it, not inside it.
    doNotFollow: { path: ['node_modules', '^src/infrastructure/persistence/generated/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
