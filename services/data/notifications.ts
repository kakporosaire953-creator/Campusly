/**
 * Notifications initiales : aucune. Les notifications naissent des
 * événements réels (inscription, nouvelles épreuves détectées…).
 */

import type { AppNotification, NotificationPreferences } from "@/types";

export const NOTIFICATIONS: AppNotification[] = [];

export const NOTIFICATION_PREFERENCES: NotificationPreferences = {
  email: true,
  push: false,
  compositionReminders: true,
  forumReplies: true,
  creditsAlerts: true,
};
