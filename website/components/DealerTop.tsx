import Link from 'next/link';
import { signOut } from '@/app/portal/actions';
import { Top } from './Chrome';
export function DealerTop({ admin }: { admin?: boolean }) {
  return <Top home="/portal"><Link href="/">See the site</Link><Link href="/portal/settings">Dealership settings</Link>{admin && <Link href="/admin">Master admin</Link>}<form action={signOut}><button className="linkish">Log out</button></form></Top>;
}
