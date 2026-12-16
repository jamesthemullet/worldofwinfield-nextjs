const nextJest = require('next/jest.js');

const createJestConfig = nextJest({
  dir: './',
});

/** @type {import('jest').Config} */
const config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/node_modules/', '<rootDir>/e2e/'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    'next/image': '<rootDir>/__mocks__/nextImageMock.tsx',
  },
  collectCoverage: true,
  collectCoverageFrom: [
    'pages/**/*.tsx',
    'pages/**/*.ts',
    'components/**/*.tsx',
    'components/**/*.ts',
    'lib/**/*.ts',
    '!lib/types.ts',
    '!**/node_modules/**',
  ],
};

// `lib/sanitize.ts` uses sanitize-html, whose parser (htmlparser2) and its dependencies are
// ESM-only. Jest can't require() those without transforming them to CommonJS, and next/jest only
// appends to its transformIgnorePatterns, so add them to its node_modules exclusion list here.
const esmPackages = [
  'htmlparser2',
  'domhandler',
  'domutils',
  'dom-serializer',
  'domelementtype',
  'entities',
];

module.exports = async () => {
  const resolved = await createJestConfig(config)();
  return {
    ...resolved,
    transformIgnorePatterns: resolved.transformIgnorePatterns.map((pattern) =>
      pattern.startsWith('/node_modules/')
        ? pattern.replace('(?!(', `(?!(${esmPackages.join('|')}|`)
        : pattern,
    ),
  };
};
