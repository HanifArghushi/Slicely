import { redirect } from "next/navigation";

//  redirect to unified login page
export default function KitchenLoginPage() {
  redirect("/login");
}
