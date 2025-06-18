module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1'
  },
  transform: {
    '^.+\\.[tj]sx?$': 'ts-jest'
  },
  globals: {
    'ts-jest': {
      diagnostics: false,
    }
  },
  testPathIgnorePatterns: ['<rootDir>/components/'],
};
