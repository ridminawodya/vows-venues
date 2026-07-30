import apiInstance from "@/lib/api";

// ── Match cards / interests ──────────────────────────────────────

export interface MatchCard {
  id: number;
  // Anonymous matchmaking — the backend only fills this in once both
  // sides have confirmed they're a couple; null everywhere else.
  full_name: string | null;
  age: number;
  age_range: string;
  province: string;
  district: string;
  education_level: string;
  religion: string;
  height_range: string;
  profession: string;
  profession_category: string;
  interests: string[];
  compatibility: number;
  // Per-category sub-scores (0-100) behind the blended compatibility
  // number — null when the pair isn't scored via the trial algorithm
  // (e.g. no linked trial record on one/both sides).
  compatibility_breakdown: Record<string, number> | { dealbreaker_failed: true } | null;
  is_kyc_verified: boolean;
  biography: string;
  family_background: string;
  expectations: string;
  phone: string | null;
  email: string | null;
  // Data URL — gated server-side by photo_unlocked/contact_unlocked; null
  // until then, same as full_name/phone/email above.
  photo: string | null;
}

export interface MatchInterestDTO {
  id: number;
  initiator: number;
  // Anonymous matchmaking — always null from the backend regardless of
  // unlock status; the real name only ever appears via CoupleProfileDTO
  // once both sides have confirmed they're a couple.
  initiator_name: string | null;
  target: number;
  target_name: string | null;
  status: "pending" | "accepted" | "declined" | "withdrawn";
  photo_unlocked: boolean;
  mutual: boolean;
  contact_unlocked: boolean;
  // Mutual "reveal full profile" gate — separate from contact_unlocked
  // (paid chat) and from CoupleProfile (marriage confirmation). True only
  // once BOTH sides have called requestReveal.
  profile_revealed: boolean;
  my_reveal_requested: boolean;
  partner_reveal_requested: boolean;
  direction: "sent" | "received" | null;
  created_at: string;
  responded_at: string | null;
  conversation_id?: string;
}

function unwrapList<T>(data: T[] | { results: T[] }): T[] {
  return Array.isArray(data) ? data : data.results;
}

export async function fetchCards(): Promise<MatchCard[]> {
  const res = await apiInstance.get("/cards/");
  return unwrapList<MatchCard>(res.data);
}

// The general feed (fetchCards) excludes anyone you've already sent a
// MatchInterest to, so once you've said "I'm Interested" their card can
// only be re-fetched by id, not found in the list anymore.
export async function fetchCardById(profileId: number): Promise<MatchCard> {
  const res = await apiInstance.get(`/cards/${profileId}/`);
  return res.data;
}

export async function sendInterest(targetProfileId: number): Promise<MatchInterestDTO> {
  const res = await apiInstance.post("/interests/", { target: targetProfileId });
  return res.data;
}

export async function listMyInterests(): Promise<MatchInterestDTO[]> {
  const res = await apiInstance.get("/interests/");
  return unwrapList<MatchInterestDTO>(res.data);
}

export async function getInterestStatus(id: number): Promise<MatchInterestDTO> {
  const res = await apiInstance.get(`/interests/${id}/status/`);
  return res.data;
}

export async function withdrawInterest(id: number): Promise<MatchInterestDTO> {
  const res = await apiInstance.post(`/interests/${id}/withdraw/`);
  return res.data;
}

// "Not Interested" from inside the Couple Room — either side of a mutual
// match may end it (unlike withdrawInterest, which is initiator-only).
export async function endMatch(id: number): Promise<MatchInterestDTO> {
  const res = await apiInstance.post(`/interests/${id}/end-match/`);
  return res.data;
}

export async function unlockPhoto(id: number, gatewayRef = ""): Promise<MatchInterestDTO> {
  const res = await apiInstance.post(`/interests/${id}/unlock-photo/`, { gateway_ref: gatewayRef });
  return res.data;
}

// Ask to reveal full profile details (real name/photo, exact age/location/
// profession) inside Couple Room — sets only the caller's own flag;
// profile_revealed only flips true once the partner also calls this.
export async function requestProfileReveal(id: number): Promise<MatchInterestDTO> {
  const res = await apiInstance.post(`/interests/${id}/request-reveal/`);
  return res.data;
}

export async function respondToInterest(
  id: number,
  action: "accept" | "decline"
): Promise<MatchInterestDTO> {
  const res = await apiInstance.patch(`/interests/${id}/respond/`, { action });
  return res.data;
}

export async function logUserAction(
  targetProfileId: number,
  action: "saved" | "viewed" | "skipped" | "reported"
): Promise<void> {
  await apiInstance.post("/actions/", { target_id: targetProfileId, action });
}

// ── Messaging ─────────────────────────────────────────────────────

export interface ConversationSummary {
  id: string;
  other_user: { id: number; first_name: string; last_name: string; email: string } | null;
  last_message: { id: string; content: string; created_at: string } | null;
  unread_count: number;
  last_message_at: string | null;
}

export interface ChatMessage {
  id: string;
  sender_id: number;
  content: string;
  image: string | null;
  read_at: string | null;
  created_at: string;
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const res = await apiInstance.get("/messaging/conversations/");
  return res.data;
}

export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const res = await apiInstance.get(`/messaging/conversations/${conversationId}/messages/`);
  return res.data;
}

export async function sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
  const res = await apiInstance.post(`/messaging/conversations/${conversationId}/messages/`, { content });
  return res.data;
}

// ── Couple profile ────────────────────────────────────────────────

export interface CoupleProfileDTO {
  exists: boolean;
  id?: number;
  couple_id?: string;
  status?: "pending" | "confirmed";
  initiator_email?: string;
  partner_email?: string;
  // Resolved server-side relative to the requesting user — always means
  // "the other person in this couple", regardless of am_i_initiator.
  partner_profile_id?: number | null;
  partner_name?: string | null;
  partner_phone?: string | null;
  partner_district?: string | null;
  partner_profession?: string | null;
  partner_bio?: string | null;
  am_i_initiator?: boolean;
  // False for an invite sent to an email with no account yet — the
  // frontend uses this to show "waiting for them to sign up" instead of
  // "waiting for them to accept" until they register and get linked.
  partner_registered?: boolean;
}

export async function getMyCoupleProfile(): Promise<CoupleProfileDTO> {
  const res = await apiInstance.get("/couple-profile/mine/");
  return res.data;
}

export async function proposeCouple(targetProfileId: number): Promise<CoupleProfileDTO> {
  const res = await apiInstance.post("/couple-profile/propose/", { target_profile_id: targetProfileId });
  return { ...res.data, exists: true };
}

// Direct partner invite for wedding-only accounts that skip matchmaking
// entirely — same pending/confirm/decline flow as proposeCouple, just
// keyed by the partner's email instead of an existing mutual match.
export async function inviteCouple(partnerEmail: string): Promise<CoupleProfileDTO> {
  const res = await apiInstance.post("/couple-profile/invite/", { partner_email: partnerEmail });
  return { ...res.data, exists: true };
}

export async function listPendingCoupleProposals(): Promise<CoupleProfileDTO[]> {
  const res = await apiInstance.get("/couple-profile/pending/");
  return res.data.map((c: CoupleProfileDTO) => ({ ...c, exists: true }));
}

export async function confirmCoupleProposal(id: number): Promise<CoupleProfileDTO> {
  const res = await apiInstance.post(`/couple-profile/${id}/confirm/`);
  return { ...res.data, exists: true };
}

export async function declineCoupleProposal(id: number): Promise<void> {
  await apiInstance.post(`/couple-profile/${id}/decline/`);
}

// ── Reports ───────────────────────────────────────────────────────
// Mirrors accounts.models.Report.REASONS on the backend.
export const REPORT_REASONS: { value: string; label: string }[] = [
  { value: "fake_photos", label: "Fake or stolen photos" },
  { value: "false_info", label: "False personal information" },
  { value: "harassment", label: "Harassment or abuse" },
  { value: "money_request", label: "Requesting money" },
  { value: "suspicious", label: "Suspicious behaviour" },
  { value: "other", label: "Other" },
];

export async function reportUser(
  reportedUserId: number,
  reason: string,
  description = ""
): Promise<void> {
  await apiInstance.post("/auth/report/", {
    reported_user_id: reportedUserId,
    reason,
    description,
  });
}