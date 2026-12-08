import AdminApp from "@/components/admin/AdminApp";

// Static shell; all data access happens in the browser with the admin's
// Supabase session and is authorised by RLS (not by hiding this URL).
export default function AdminPage() {
  return <AdminApp />;
}
