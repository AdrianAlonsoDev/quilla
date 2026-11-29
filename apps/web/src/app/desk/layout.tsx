import { workQueue } from "@quilla/application";
import {
  team,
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
  const user = await team();
  const conversations = operations.conversations(user);
  const pending = workQueue({ ...operations.overview(user), conversations })
    .attention.length;
  return (
    <AppShell
      cardPayments={payments.provider === "stripe"}
      actor={user}
      unreadCount={operations
        .conversations(user)
        .reduce((n, c) => n + c.unread, 0)}
      brand={repository.brand(user.workspaceId)}
      labels={vocabulary(user.workspaceId)}
      active="desk"
      mode="desk"
      counts={{
        ...repository.workbenchCounts(user.workspaceId),
        inbox: pending,
      }}
    >
      {children}
    </AppShell>
  );
}
