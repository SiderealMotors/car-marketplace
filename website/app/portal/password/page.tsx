import { DealerTop } from '@/components/DealerTop';
import { PasswordForm } from '@/components/PortalForms';
import { requireUser } from '@/lib/supabase/server';
export default async function Password() { await requireUser(); return <><DealerTop /><main className="wrap page" style={{ gap: 24 }}><h1>Choose a new password</h1><PasswordForm /></main></>; }
