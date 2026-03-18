'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, ReactNode } from 'react';
import NextTopLoader from 'nextjs-toploader';
import { AuthProvider } from '../context/AuthContext';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NextTopLoader color="#1755C8" height={3} showSpinner={false} />
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
