import { randomInt } from "node:crypto";
import { Item } from "../types";

export interface PickupNotification {
  pickup_code: string;
  pickup_location: string;
  time_window: string;
  message: string;
}

export function pickupNotification(item: Item, code: string): PickupNotification {
  const location = "Campus Help Desk (Main Block, Ground Floor)";
  const window = "help desk hours (9:00 AM to 6:00 PM), within 48 hours of issue";
  return {
    pickup_code: code,
    pickup_location: location,
    time_window: window,
    message: "Ownership verified for " + item.title + ". Present pickup code " + code + " at the " + location + " during " + window + ".",
  };
}

export async function runNotifierAgent(item: Item): Promise<PickupNotification> {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return pickupNotification(item, code);
}
