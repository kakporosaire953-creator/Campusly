/**
 * notificationService — SIMULATION frontend
 * Aucune notification n'est envoyée (ni e-mail, ni push).
 * Endpoints futurs : GET /api/notifications, POST /api/notifications/:id/read,
 * POST /api/notifications/read-all, GET/PATCH /api/notifications/preferences.
 */

import type {
  AppNotification,
  FacultyCode,
  NotificationPreferences,
  NotificationServiceContract,
  WhatsAppAlertPreferences,
} from "@/types";
import { DEMO_NOTIFICATIONS, DEMO_NOTIFICATION_PREFERENCES } from "./mocks/fixtures/notifications";
import { PUBLISHED_EXAMS } from "./mocks/fixtures/exams";
import { demoDelay, demoStore, nowIso, uid } from "./mocks/store";

const LIST_KEY = "notifications";
const PREFS_KEY = "notification-preferences";

class NotificationService implements NotificationServiceContract {
  private all(): AppNotification[] {
    return demoStore.read<AppNotification[]>(LIST_KEY, DEMO_NOTIFICATIONS);
  }

  async list(query?: { unreadOnly?: boolean; page?: number; pageSize?: number }) {
    await demoDelay(90);
    const all = this.all();
    const filtered = query?.unreadOnly ? all.filter((item) => !item.read) : all;
    return {
      items: filtered,
      total: filtered.length,
      unread: all.filter((item) => !item.read).length,
    };
  }

  async markAsRead(id: string): Promise<void> {
    await demoDelay(60);
    demoStore.write(
      LIST_KEY,
      this.all().map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  }

  async markAllAsRead(): Promise<void> {
    await demoDelay(80);
    demoStore.write(
      LIST_KEY,
      this.all().map((item) => ({ ...item, read: true })),
    );
  }

  /** Crée une notification locale (ex. bienvenue à l'inscription). */
  async createLocal(entry: {
    type: AppNotification["type"];
    title: string;
    message: string;
    href?: string;
  }): Promise<void> {
    const notification: AppNotification = {
      id: uid("notif"),
      read: false,
      createdAt: nowIso(),
      ...entry,
    };
    demoStore.write(LIST_KEY, [notification, ...this.all()]);
  }

  /**
   * Détecte les épreuves publiées depuis la dernière visite dans la faculté
   * de l'étudiant et crée une notification locale (« nouvelle épreuve »).
   * La première synchronisation sert de référence : elle ne génère aucune
   * alerte rétroactive. Si les alertes de la faculté sont désactivées dans
   * les préférences WhatsApp, la référence avance sans notifier.
   */
  async syncNewExamsForUser(user: {
    id: string;
    faculty: FacultyCode;
    whatsappAlerts?: WhatsAppAlertPreferences;
  }): Promise<number> {
    const current = PUBLISHED_EXAMS.filter((exam) => exam.faculty === user.faculty);
    const ids = current.map((exam) => exam.id);
    const key = `known-exam-ids:${user.id}`;
    const known = demoStore.read<string[] | null>(key, null);
    if (known === null) {
      demoStore.write(key, ids);
      return 0;
    }
    const fresh = current.filter((exam) => !known.includes(exam.id));
    demoStore.write(key, ids);
    if (fresh.length === 0) return 0;
    if (user.whatsappAlerts && !user.whatsappAlerts.newExams) return fresh.length;
    const first = fresh[0];
    await this.createLocal({
      type: "exam",
      title: `${fresh.length} nouvelle(s) épreuve(s) dans ta faculté`,
      message: `Nouvelle épreuve publiée : ${first.subject} — ${first.title}.`,
      href: `/dashboard/epreuves?faculte=${user.faculty}`,
    });
    return fresh.length;
  }

  async preferences(): Promise<NotificationPreferences> {
    await demoDelay(50);
    return demoStore.read<NotificationPreferences>(PREFS_KEY, DEMO_NOTIFICATION_PREFERENCES);
  }

  async updatePreferences(input: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    await demoDelay(120);
    const next = { ...(await this.preferences()), ...input };
    demoStore.write(PREFS_KEY, next);
    return next;
  }

  /** Lecture synchrone du compteur, pour le badge de l'en-tête. */
  unreadCount(): number {
    return this.all().filter((item) => !item.read).length;
  }
}

export const notificationService = new NotificationService();
