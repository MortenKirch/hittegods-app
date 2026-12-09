/** An invitation to the logged-in user (GET /me/invitations). */
export type MyInvitation = {
  id: string;
  organizationId: string;
  organizationName: string;
  logoUrl: string | null;
  primaryColor: string | null;
  invitedByName: string | null;
  createdAt: string;
  expiresAt: string;
};

/** An unanswered invitation, as owners and admins see it (GET /organizations/{id}/invitations). */
export type PendingInvitation = {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
};
