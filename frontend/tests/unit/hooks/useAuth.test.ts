import { renderHook } from '@testing-library/react';
import { useAuth } from '@/features/users/hooks/use-auth';

describe('useAuth', () => {
  it('returns user', () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current).toBeDefined();
  });
});
