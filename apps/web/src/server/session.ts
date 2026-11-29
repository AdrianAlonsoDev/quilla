import type { QuillaAuth } from "@quilla/auth/factory";
import type { Repository } from "@quilla/database";
/** Never trusts an actor or role supplied by the caller. */
export function actorResolver(auth: QuillaAuth, repository: Repository) {
  return async (headers: Headers) => {
    const session = await auth.api.getSession({ headers });
    if (!session) return null;
    return repository.actor(session.user);
  };
}
