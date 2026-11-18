/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  mutate: ['src/lib/**/*.js', 'src/context/**/*.jsx', 'src/hooks/useMediaQuery.js', '!src/**/*.test.*'],
  thresholds: { high: 90, low: 80, break: 80 },
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: { fileName: 'mutation.local/critical/mutation.html' },
  jsonReporter: { fileName: 'mutation.local/critical/mutation.json' },
  incrementalFile: 'mutation.local/critical/incremental.json',
  tempDirName: '.stryker.local',
  ignorePatterns: ['dist', 'fonts-src.local', 'mutation.local', 'verify.local'],
  disableBail: true,
};
