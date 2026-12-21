'use client';

import { grozzeAuth, SENSITIVE_MUTATION } from '@/shared/api';
import { useMutation, useQuery } from '@tanstack/react-query';

/** Sends the reset link. Same answer whether the e-mail has an account or not. */
export function useForgotPasswordMutation() {
  return useMutation({
    meta: {
      analytics: {
        name: 'password_reset_request',
        success: 'password_reset_request',
      },
    },
    mutationFn: (email: string) => grozzeAuth.forgotPassword(email),
  });
}

/** Sets the new password with the e-mail's token; every session is logged out. */
export function useResetPasswordMutation() {
  return useMutation({
    ...SENSITIVE_MUTATION,
    meta: { analytics: { name: 'password_reset', success: 'password_reset' } },
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      grozzeAuth.resetPassword(token, password),
  });
}

/** Checks the e-mail's link on page load: valid → the account's e-mail. */
export function useResetTokenQuery(token: string) {
  return useQuery({
    queryKey: ['grozze', 'reset-token', token],
    queryFn: () => grozzeAuth.verifyResetToken(token),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
}
