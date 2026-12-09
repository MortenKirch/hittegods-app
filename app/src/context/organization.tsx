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

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Ejer",
  admin: "Administrator",
  member: "Medlem",
};

export type Organization = {
  id: string;
  name: string;
  initials: string;
  color: string;
  role?: Role;
  description?: string | null;
  email?: string | null;
  phone?: string | null;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  pickupInfo?: string | null;
};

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

export const NETWORK: Organization = {
  id: "network",
  name: "Hittegodscentralen",
  initials: "HC",
  color: "#6B4A36",
};

const COLORS = [
  "#2B5F82",
  "#B9533A",
  "#5B8F4E",
  "#8A5A9E",
  "#B8924F",
  "#3E7C7B",
];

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

export const canCustomize = (org: Organization) =>
  org.role === "owner" || org.role === "admin";

type OrganizationContextValue = {
  organizations: Organization[];
  current: Organization;
  setCurrentId: (id: string) => void;

  updateOrganization: (id: string, form: FormData) => Promise<void>;
  /** Fetches the user's organizations again, e.g. after joining one. */
  reload: () => void;
};

const OrganizationContext = createContext<OrganizationContextValue | null>(
  null,
);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, authRequest } = useAuth();
  const [memberships, setMemberships] = useState<Organization[]>([]);
  const [currentId, setCurrentId] = useState(NETWORK.id);

  const reload = useCallback(() => {
    authRequest<ApiOrganization[]>("/me/organizations")
      .then((orgs) => setMemberships(orgs.map(toOrganization)))
      .catch(() => {});
  }, [authRequest]);

  useEffect(() => {
    if (isSignedIn) reload();
  }, [isSignedIn, reload]);

  const updateOrganization = useCallback(
    async (id: string, form: FormData) => {
      const saved = await authRequest<ApiOrganization>(`/organizations/${id}`, {
        method: "PATCH",
        body: form,
      });
      setMemberships((list) =>
        list.map((org) => (org.id === id ? toOrganization(saved) : org)),
      );
    },
    [authRequest],
  );

  const value = useMemo(() => {
    const organizations = [NETWORK, ...(isSignedIn ? memberships : [])];

    const current = organizations.find((o) => o.id === currentId) ?? NETWORK;
    return { organizations, current, setCurrentId, updateOrganization, reload };
  }, [isSignedIn, memberships, currentId, updateOrganization, reload]);

  return <OrganizationContext value={value}>{children}</OrganizationContext>;
}

export function useOrganization() {
  const value = use(OrganizationContext);
  if (!value) {
    throw new Error("useOrganization must be used inside OrganizationProvider");
  }
  return value;
}
