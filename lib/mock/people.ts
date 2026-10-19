import type { User, Workspace } from "../types";

export const workspace: Workspace = {
  id: "ws_fieldstone",
  name: "Fieldstone",
  plan: "Pro plan",
  website: "fieldstone.com",
  currency: "USD",
  defaultTimeoutHours: 4,
};

export const CURRENT_USER_ID = "usr_priya";

export const users: User[] = [
  { id: "usr_priya", name: "Priya Raman", email: "priya@fieldstone.com", role: "admin", title: "Controller", team: "Finance", location: "Brooklyn, NY", timeZone: "Eastern Time" },
  { id: "usr_maya", name: "Maya Chen", email: "maya@fieldstone.com", role: "approver", title: "Support lead", team: "Support", location: "Austin, TX", timeZone: "Central Time" },
  { id: "usr_daniel", name: "Daniel Okafor", email: "daniel@fieldstone.com", role: "approver", title: "Sales manager", team: "Sales", location: "Chicago, IL", timeZone: "Central Time" },
  { id: "usr_tom", name: "Tom Becker", email: "tom@fieldstone.com", role: "approver", title: "IT admin", team: "IT", location: "Denver, CO", timeZone: "Mountain Time" },
  { id: "usr_leah", name: "Leah Novak", email: "leah@fieldstone.com", role: "auditor", title: "Compliance", team: "Compliance", location: "New York, NY", timeZone: "Eastern Time" },
  { id: "usr_jonah", name: "Jonah Weiss", email: "jonah@fieldstone.com", role: "approver", title: "Operations lead", team: "Operations", location: "Brooklyn, NY", timeZone: "Eastern Time" },
];

export const userById = Object.fromEntries(users.map((u) => [u.id, u])) as Record<string, User>;
