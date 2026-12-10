import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { DEFAULT_LANDING_PATH } from '@/lib/landing-path';

export default async function HomePage() {
  const cookieStore = await cookies();
  const hasAuth = cookieStore.get('auth_token')?.value || cookieStore.get('refresh_token')?.value;
  redirect(hasAuth ? DEFAULT_LANDING_PATH : '/login');
}
