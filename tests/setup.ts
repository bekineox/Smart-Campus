import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './mocks/server';

// Start the MSW API mock server for the whole suite.
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'warn' });
});

// Reset DOM and request handlers between tests for isolation.
afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
