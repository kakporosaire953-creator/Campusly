/**
 * Contrats Notifications — Campusly
 * ---------------------------------------------------------------------------
 * Cible : notifications persistées côté serveur + diffusion temps réel
 * (polling court ou WebSocket). Le module serveur n'est pas encore
 * branché : les notifications actuelles sont locales à l'appareil,
 * sans aucune diffusion simulée.
 */

import type { PageQuery } from "./common";

export type NotificationType =
  | "system"
  | "credits"
  | "classroom"
  | "composition"
  | "forum"
  | "ai"
  | "exam";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  /** Route interne à ouvrir au clic. */
  href?: string;
  /** Libellé d'action affiché sur la notification. */
  actionLabel?: string;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  compositionReminders: boolean;
  forumReplies: boolean;
  creditsAlerts: boolean;
}

export interface NotificationServiceContract {
  list(query?: PageQuery & { unreadOnly?: boolean }): Promise<{ items: AppNotification[]; total: number; unread: number }>;
  markAsRead(id: string): Promise<void>;
  markAllAsRead(): Promise<void>;
  preferences(): Promise<NotificationPreferences>;
  updatePreferences(input: Partial<NotificationPreferences>): Promise<NotificationPreferences>;
}
