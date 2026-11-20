import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/auth";
import { initials } from "@/lib/utils";

export type Role = "owner" | "admin" | "member";

/** The role in Danish, e.g. for the badge under the organization's name. */
export const ROLE_LABELS: Record<Role, string> = {
  owner: "Ejer",
  admin: "Administrator",
  member: "Medlem",
};

export type Organization = {
  id: string;
  name: string;
  initials: string;
  /** Background of the initials when there is no logo. */
  color: string;
  /** The user's role. Missing for the whole network ("Hittegodscentralen"). */
  role?: Role;
  description?: string | null;
  email?: string | null;
  phone?: string | null;
  // How the organization's pages look. Missing = the app's own look.
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  pickupInfo?: string | null;
};

/** What GET /me/organizations (and PATCH /organizations/{id}) send. */
type ApiOrganization = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  logoUrl: string | null;
  coverImageUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  pickupInfo: string | null;
};

/**
 * "Hittegodscentralen": the whole network, not one organization. Everyone has
 * it, and it's not a row in the database.
 */
export const NETWORK: Organization = {
  id: "network",
  name: "Hittegodscentralen",
  initials: "HC",
  color: "#6B4A36",
};

// Colors for the initials of organizations without their own color, picked
// from the id so the same organization always gets the same color.
const COLORS = ["#2B5F82", "#B9533A", "#5B8F4E", "#8A5A9E", "#B8924F", "#3E7C7B"];

function colorFor(id: string) {
  let sum = 0;
  for (const char of id) sum += char.charCodeAt(0);
  return COLORS[sum % COLORS.length];
}

function toOrganization(org: ApiOrganization): Organization {
  return {
    ...org,
    initials: initials(org.name),
    color: org.primaryColor ?? colorFor(org.id),
  };
}

/** Is the user allowed to change this organization's look? */
export const canCustomize = (org: Organization) =>
  org.role === "owner" || org.role === "admin";

type OrganizationContextValue = {
  /** The whole network first, then the organizations the user is a member of. */
  organizations: Organization[];
  current: Organization;
  setCurrentId: (id: string) => void;
  /**
   * Saves an organization's look (PATCH /organizations/{id}) and shows the
   * result right away. `form` holds the colors, pickup text and pictures.
   */
  updateOrganization: (id: string, form: FormData) => Promise<void>;
};

const OrganizationContext = createContext<OrganizationContextValue | null>(null);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, authRequest } = useAuth();
  const [memberships, setMemberships] = useState<Organization[]>([]);
  const [currentId, setCurrentId] = useState(NETWORK.id);

  // Fetch the user's organizations after logging in. State is only set when
  // the request finishes; a failed request just leaves the network.
  useEffect(() => {
    if (!isSignedIn) return;
    let current = true;
    authRequest<ApiOrganization[]>("/me/organizations")
      .then((orgs) => current && setMemberships(orgs.map(toOrganization)))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [isSignedIn, authRequest]);

  const updateOrganization = useCallback(
    async (id: string, form: FormData) => {
      const saved = await authRequest<ApiOrganization>(`/organizations/${id}`, {
        method: "PATCH",
        body: form,
      });
      setMemberships((list) => list.map((org) => (org.id === id ? toOrganization(saved) : org)));
    },
    [authRequest],
  );

  const value = useMemo(() => {
    // After logging out, the previous user's organizations are not shown.
    const organizations = [NETWORK, ...(isSignedIn ? memberships : [])];
    // If the chosen organization is gone (e.g. left it), fall back to the network.
    const current = organizations.find((o) => o.id === currentId) ?? NETWORK;
    return { organizations, current, setCurrentId, updateOrganization };
  }, [isSignedIn, memberships, currentId, updateOrganization]);

  return <OrganizationContext value={value}>{children}</OrganizationContext>;
}

export function useOrganization() {
  const value = use(OrganizationContext);
  if (!value) {
    throw new Error("useOrganization must be used inside OrganizationProvider");
  }
  return value;
}
