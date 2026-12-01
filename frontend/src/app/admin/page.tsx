import { AdminLeadsView } from "@/components/AdminLeadsView";
import { AdminShell } from "@/components/AdminShell";

export default function AdminIndexPage() {
  return (
    <AdminShell>
      <AdminLeadsView />
    </AdminShell>
  );
}
