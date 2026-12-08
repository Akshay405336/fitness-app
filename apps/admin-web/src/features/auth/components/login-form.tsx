'use client';

import { type AdminLoginRequest, AUTH_ERROR_CODES } from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Dumbbell, Loader2, Lock } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

import { FormField } from '@/components/forms/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api/api-error';

import { useLogin } from '../hooks/use-login';
import { adminLoginRequestSchema } from '../schemas/auth.schema';
import { PasswordInput } from './password-input';

interface LoginFormProps {
  redirectPath?: string | null;
}

export function LoginForm({ redirectPath }: LoginFormProps) {
  const loginMutation = useLogin(redirectPath);

  const form = useForm<AdminLoginRequest>({
    resolver: zodResolver(adminLoginRequestSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  function resolveFormErrorMessage(error: unknown): string | undefined {
    if (!error) {
      return undefined;
    }
    if (error instanceof ApiClientError) {
      if (error.code === AUTH_ERROR_CODES.TOO_MANY_LOGIN_ATTEMPTS || error.statusCode === 429) {
        return 'Too many failed sign-in attempts. Please wait a few minutes and try again.';
      }
      if (error.code === AUTH_ERROR_CODES.INVALID_CREDENTIALS || error.statusCode === 401) {
        return 'Invalid email address or password.';
      }
      return error.message;
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'Unable to sign in right now. Please try again.';
  }

  const formErrorMessage = resolveFormErrorMessage(loginMutation.error);

  const onSubmit = form.handleSubmit((values) => {
    loginMutation.mutate(values);
  });

  return (
    <Card className="w-full max-w-[420px] rounded-[12px] border-border shadow-sm">
      <CardHeader className="space-y-3 pb-4 text-center">
        <div className="mx-auto flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Dumbbell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold tracking-tight text-foreground">Fitness Platform</p>
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Admin Console
            </p>
          </div>
        </div>
        <div className="space-y-1 pt-1">
          <CardTitle className="text-xl font-semibold tracking-tight">Welcome back</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Sign in with your administrator credentials to manage the platform.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-4">
          {formErrorMessage ? (
            <Alert
              variant="destructive"
              role="alert"
              className="border-destructive/30 bg-error-surface/70 text-destructive"
            >
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertDescription className="text-xs font-medium">
                {formErrorMessage}
              </AlertDescription>
            </Alert>
          ) : null}

          <Controller
            control={form.control}
            name="email"
            render={({ field, fieldState }) => (
              <FormField
                label="Email address"
                htmlFor="login-email"
                required
                error={fieldState.error?.message}
              >
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@company.com"
                  disabled={loginMutation.isPending}
                  aria-invalid={Boolean(fieldState.error)}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              </FormField>
            )}
          />

          <Controller
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <FormField
                label="Password"
                htmlFor="login-password"
                required
                error={fieldState.error?.message}
              >
                <PasswordInput
                  id="login-password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={loginMutation.isPending}
                  aria-invalid={Boolean(fieldState.error)}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              </FormField>
            )}
          />

          <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
            {loginMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign in</span>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border py-3.5">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Secure administrator access</span>
        </p>
      </CardFooter>
    </Card>
  );
}
