export type ProfileReturnSource =
  | "settings"
  | "profile-settings"
  | "directory"
  | "feed"
  | "review"
  | "world";

export interface ProfileBackTarget {
  label: string;
  href: string;
}

const BACK_TARGETS: Record<ProfileReturnSource, ProfileBackTarget> = {
  settings: { label: "Settings", href: "/settings" },
  "profile-settings": { label: "Edit Profile", href: "/settings?tab=profile" },
  directory: { label: "Team directory", href: "/settings?tab=directory" },
  feed: { label: "Team feed", href: "/feed" },
  review: { label: "Review queue", href: "/review" },
  world: { label: "OJT World", href: "/world" },
};

export function parseProfileReturnSource(
  raw: string | undefined,
): ProfileReturnSource | null {
  if (!raw) return null;
  if (Object.prototype.hasOwnProperty.call(BACK_TARGETS, raw)) {
    return raw as ProfileReturnSource;
  }
  return null;
}

export function getProfileBackTarget(
  source: ProfileReturnSource | null,
): ProfileBackTarget | null {
  return source ? BACK_TARGETS[source] : null;
}

export function buildMemberProfileHref(
  memberId: string,
  options?: {
    tab?: "posts" | "docs";
    from?: ProfileReturnSource | null;
  },
): string {
  const params = new URLSearchParams();
  if (options?.tab === "docs") {
    params.set("tab", "docs");
  }
  if (options?.from) {
    params.set("from", options.from);
  }
  const query = params.toString();
  return query ? `/profile/${memberId}?${query}` : `/profile/${memberId}`;
}
