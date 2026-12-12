"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface DayMemberFilterProps {
  date: string;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
}

export function DayMemberFilter({
  date,
  memberId,
  members,
}: DayMemberFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(nextMemberId: string) {
    const params = new URLSearchParams({ scope: "team" });
    if (nextMemberId) {
      params.set("member", nextMemberId);
    }
    startTransition(() => {
      router.push(`/day/${date}?${params.toString()}`);
    });
  }

  return (
    <select
      aria-label="Filter day by teammate"
      value={memberId ?? ""}
      disabled={isPending}
      onChange={(e) => handleChange(e.target.value)}
      className={cn(
        "select-field h-9 min-w-0 flex-1 rounded-md border border-border px-2.5 text-xs font-medium text-foreground transition-opacity duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:flex-initial md:h-7",
        isPending && "opacity-70",
      )}
    >
      <option value="">All teammates ({members.length})</option>
      {members.map((member) => (
        <option key={member.id} value={member.id}>
          {member.full_name}
        </option>
      ))}
    </select>
  );
}
