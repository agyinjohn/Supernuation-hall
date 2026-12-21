import type { Condition } from "./types";

/** Items checked at check-in and check-out (VA-07). Fridge added per the client meeting. */
export const INVENTORY = ["Bed", "Mattress", "Wardrobe", "Desk", "Chair", "Fan", "Fridge"] as const;

export const CONDITION_LABEL: Record<Condition, string> = { good: "Good", fair: "Fair", damaged: "Damaged", missing: "Missing" };
