// Turns the hard rules of AGENTS.md into lint errors.
import tseslint from 'typescript-eslint';

const noClockOrRandom = [
  {
    // `new Date()` reads the clock; `new Date(other.getTime())` only copies a time given from outside.
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: 'AGENTS.md rule 4: time reaches this layer only through a port (e.g. a clock).',
  },
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: 'AGENTS.md rule 4: time reaches this layer only through a port (e.g. a clock).',
  },
  {
    selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
    message: 'AGENTS.md rule 4: randomness reaches this layer only through a port.',
  },
];

const noProcessEnv = {
  selector: "MemberExpression[object.name='process'][property.name='env']",
  message: 'Environment variables are read only in src/infrastructure.',
};

const noUnknown = {
  selector: 'TSUnknownKeyword',
  message: 'AGENTS.md rule 5: no `unknown`; give the value a real type.',
};

// AGENTS.md "Tests": a test of a behavior says WHAT happens; its Testing API builds and checks.
const cleanTest = [
  {
    selector: "CallExpression[callee.name='expect']",
    message:
      'AGENTS.md "Tests": no `expect` in a test; check through a `then...` of its Testing API.',
  },
  {
    selector: 'NewExpression:not([callee.name=/(TestApi|Error)$/])',
    message:
      'AGENTS.md "Tests": a test builds only its Testing API and errors; objects come from a Mother or the API.',
  },
];

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'node_modules/', 'src/infrastructure/persistence/generated/'] },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // AGENTS.md rule 5: typed returns, no any, no downcasting.
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      // Nest modules and controllers are decorated classes that may have no members.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/infrastructure/**'],
    rules: { 'no-restricted-syntax': ['error', noProcessEnv, noUnknown] },
  },
  {
    files: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
    rules: {
      'no-restricted-syntax': ['error', noProcessEnv, noUnknown, ...noClockOrRandom],
      // AGENTS.md rule 1, also enforced by dependency-cruiser.
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^(?!\\.)', message: 'AGENTS.md rule 1: no libraries here.' }] },
      ],
    },
  },
  {
    // Tests of a behavior: the domain, the use cases and the aspects. Adapter and infrastructure
    // tests follow one class each (AGENTS.md, "Tests").
    files: [
      'test/unit/{application,aspects,games,identity,leaderboard,levels,progress}/**/*.spec.ts',
    ],
    rules: { 'no-restricted-syntax': ['error', ...cleanTest] },
  },
);
