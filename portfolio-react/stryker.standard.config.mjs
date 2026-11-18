/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  mutate: [
    'src/App.jsx',
    'src/components/**/*.jsx',
    'src/sections/**/*.jsx',
    'src/hooks/**/*.js',
    '!src/hooks/useMediaQuery.js',
    'scripts/lib/**/*.mjs',
    'vite/inline-boot.js',
    '!**/*.test.*',
  ],
  mutator: { excludedMutations: ['StringLiteral'] },
  thresholds: { high: 85, low: 75, break: 75 },
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: { fileName: 'mutation.local/standard/mutation.html' },
  jsonReporter: { fileName: 'mutation.local/standard/mutation.json' },
  incrementalFile: 'mutation.local/standard/incremental.json',
  tempDirName: '.stryker.local',
  ignorePatterns: ['dist', 'fonts-src.local', 'mutation.local', 'verify.local'],
};
