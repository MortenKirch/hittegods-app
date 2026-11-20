import { createContext, use, useState, type ReactNode } from "react";

export type Organization = {
  id: string;
  name: string;
  initials: string;
  color: string;
};

// Placeholder data until the backend exists.
export const MOCK_ORGANIZATIONS: Organization[] = [
  { id: "hc", name: "Hittegodscentralen", initials: "HC", color: "#6B4A36" },
  { id: "af", name: "Aarhus Friskole", initials: "AF", color: "#2B5F82" },
  { id: "aa", name: "Aarhus Kommune", initials: "AA", color: "#B9533A" },
  { id: "d1", name: "Dokk1", initials: "D1", color: "#5B8F4E" },
];

type OrganizationContextValue = {
  organizations: Organization[];
  current: Organization;
  setCurrentId: (id: string) => void;
};

const OrganizationContext = createContext<OrganizationContextValue | null>(
  null,
);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const organizations = MOCK_ORGANIZATIONS;
  const [currentId, setCurrentId] = useState(organizations[0].id);
  const current =
    organizations.find((o) => o.id === currentId) ?? organizations[0];

  return (
    <OrganizationContext value={{ organizations, current, setCurrentId }}>
      {children}
    </OrganizationContext>
  );
}

export function useOrganization() {
  const value = use(OrganizationContext);
  if (!value) {
    throw new Error("useOrganization must be used inside OrganizationProvider");
  }
  return value;
}
