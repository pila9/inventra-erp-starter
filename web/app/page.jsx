import { redirect } from "next/navigation";

// "/" has always led to the shop.
export default function Root() {
  redirect("/shop");
}
