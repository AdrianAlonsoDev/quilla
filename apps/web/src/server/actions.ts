"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { dispatch } from "./container";
import type { ActionState } from "./dispatch";
export type { ActionState } from "./dispatch";
export async function mutate(
  _state: ActionState,
  data: FormData,
): Promise<ActionState> {
  const result = await dispatch(await headers(), data);
  if (result.code === "UNAUTHENTICATED") redirect("/login");
  if (!result.error || data.get("intent") === "send-notices")
    revalidatePath("/", "layout");
  if (result.target && data.get("intent") !== "request")
    redirect(result.target);
  return result;
}
