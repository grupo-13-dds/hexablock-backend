// Enforces the dependency rule of AGENTS.md: imports only point inward.
// domain <- application <- interface-adapters <- infrastructure
// (the persistence adapters also import the generated Prisma client: its types and its error classes)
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
      comment:
        'Interface adapters may use application and domain, never infrastructure. The one exception is the generated Prisma client, which the persistence adapters adapt to the ports.',
      severity: 'error',
      from: { path: '^src/interface-adapters/' },
      to: {
        path: '^src/infrastructure/',
        pathNot: '^src/infrastructure/persistence/generated/',
      },
    },
    {
      name: 'only-persistence-adapters-know-the-prisma-client',
      comment:
        'Only src/interface-adapters/persistence/ may import the generated Prisma client; controllers and the rest of the adapters never touch the database.',
      severity: 'error',
      from: {
        path: '^src/interface-adapters/',
        pathNot: '^src/interface-adapters/persistence/',
      },
      to: { path: '^src/infrastructure/persistence/generated/' },
    },
    {
      name: 'controllers-do-not-know-persistence',
      comment:
        'Only the composition root wires the repositories: the rest of the interface adapters reach them through the application ports, never by importing src/interface-adapters/persistence/.',
      severity: 'error',
      from: {
        path: '^src/interface-adapters/',
        pathNot: '^src/interface-adapters/persistence/',
      },
      to: { path: '^src/interface-adapters/persistence/' },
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
