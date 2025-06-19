import React from 'react';

import { render } from '@testing-library/react-native';
import { ErrorBoundary } from '@/components/ErrorBoundary';

function ProblemChild() {
  throw new Error('Boom');
}

describe('ErrorBoundary', () => {
  it('catches errors and shows fallback', () => {
    const { getByText } = render(
      React.createElement(
        ErrorBoundary,
        null,
        React.createElement(ProblemChild),
      ),
    );

    expect(getByText('Something went wrong')).toBeTruthy();
    expect(getByText('Boom')).toBeTruthy();
  });
});

// Expo Router treats all files under the `app/` directory as potential routes.
// To avoid "missing default export" errors when the tests run, we provide a
// dummy component export. This component is never used at runtime.
export default function ErrorBoundaryTest() {
  return null;
}
