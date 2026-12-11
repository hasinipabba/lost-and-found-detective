/**
 * Core data models for Lost & Found Detective.
 */

export type ItemType = "lost" | "found";

export type ItemCategory =
  | "ID card"
  | "wallet"
  | "phone"
  | "earbuds"
  | "water bottle"
  | "charger"
  | "keys"
  | "backpack";

export type CampusZone =
  | "Library"
  | "Canteen"
  | "Main Block"
  | "Parking"
  | "Sports Ground"
  | "Hostel Gate";

export type ItemStatus = "open" | "matched" | "claimed";

export interface Item {
  id: string;
  type: ItemType;
  category: ItemCategory;
  title: string;
  color: string;
  brand: string;
  public_description: string;
  private_details: string[];
  zone: CampusZone;
  timestamp: string; // ISO 8601 timestamp
  image_url: string;
  status: ItemStatus;
  reporter_name: string;
  owner_id?: string;
  matching_status?: "pending" | "complete" | "unavailable";
}

export type MatchStatus = "suggested" | "verifying" | "verified" | "rejected";

export type JevDecisionStatus =
  | "possible_match"
  | "no_clear_match"
  | "unavailable"
  | "skipped";

export interface JevDecision {
  lost_id: string;
  status: JevDecisionStatus;
  label: string;
  suggested_found_id?: string;
  confidence?: number;
  shortlisted_ids: string[];
  updated_at: string;
}

export interface Match {
  id: string;
  lost_id: string;
  found_id: string;
  score: number; // 0-100
  reasons: string[];
  doubts: string[];
  status: MatchStatus;
  jev_status?: "possible_match" | "not_selected";
  jev_confidence?: number;
  created_at?: string;
}

export interface Verification {
  id: string;
  match_id: string;
  questions: string[];
  answers: string[];
  correct_count: number;
  flags: string[];
  claimant_name?: string;
  pickup_code?: string;
  pickup_expires_at?: string;
  redeemed_at?: string;
  redeemed_by?: string;
  notifier_message?: string;
  created_at?: string;
}

export type AgentName =
  | "Vision"
  | "Matcher"
  | "Verifier"
  | "FraudGuard"
  | "Notifier"
  | "System";

export interface AgentLog {
  id: string;
  timestamp: string;
  agent: AgentName;
  message: string;
}

export interface StoreData {
  items: Item[];
  matches: Match[];
  verifications: Verification[];
  logs: AgentLog[];
  jev_decisions?: Record<string, JevDecision>;
}
