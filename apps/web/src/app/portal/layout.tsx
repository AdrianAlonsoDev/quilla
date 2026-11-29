import {
  actor,
  repository,
  operations,
  payments,
  vocabulary,
} from "../../server/container";
import { Shell as AppShell } from "../../components/shell";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await actor();
  return (
    <AppShell
      cardPayments={payments.provider === "stripe"}
      actor={user}
      unreadCount={operations
        .conversations(user)
        .reduce((n, c) => n + c.unread, 0)}
      brand={repository.brand(user.workspaceId)}
      labels={vocabulary(user.workspaceId)}
      active="portal"
      mode="portal"
    >
      {children}
    </AppShell>
  );
}
