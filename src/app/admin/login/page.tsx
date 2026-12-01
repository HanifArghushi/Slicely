import { redirect } from "next/navigation";

// redirect to unified login page
export default function AdminLoginPage() {
  redirect("/login");
}
