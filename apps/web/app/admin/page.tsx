import { AdminDashboard } from '@/components/admin-dashboard';
import { Disclaimer } from '@/components/disclaimer';

export const dynamic = 'force-dynamic';

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <div className="py-10">
        <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
        <p className="mt-2 text-muted-foreground">Source health and manual controls</p>
      </div>
      <AdminDashboard />
      <Disclaimer />
    </main>
  );
}
