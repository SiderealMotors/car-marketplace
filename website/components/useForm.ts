'use client';
import { startTransition, useActionState } from 'react';

// Like useActionState, but keeps what the person typed when the server says something needs fixing.
export function useForm<T>(action: (state: T | null, data: FormData) => Promise<T | null>) {
  const [state, run, busy] = useActionState(action as (s: Awaited<T | null>, d: FormData) => Promise<T | null>, null as Awaited<T | null>);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); };
  return [state as T | null, onSubmit, busy] as const;
}
