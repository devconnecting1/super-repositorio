export async function leaveAdminView() {
  await fetch("/admin/sair", { method: "POST" });
  window.location.assign("/dashboard/default");
}
