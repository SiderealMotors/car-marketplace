import Link from 'next/link';
import { Top } from '@/components/Chrome';
export default function NotFound() {
  return <><Top /><main className="wrap page"><div className="stack"><h1>This page isn&rsquo;t here</h1><p className="soft">If it was a car, it may have been sold.</p><p><Link className="btn" href="/">See cars for sale</Link></p></div></main></>;
}
