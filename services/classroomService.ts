/**
 * classroomService — fonctionnement local en attendant le backend du module
 * ---------------------------------------------------------------------------
 * Les classrooms créées ou rejointes restent dans le navigateur. Aucun membre
 * n'est réellement invité, aucune ressource n'est stockée sur R2.
 *
 * Endpoints futurs : GET /api/classrooms, GET /api/classrooms/:id,
 * POST /api/classrooms, POST /api/classrooms/join, POST /api/classrooms/:id/posts.
 */

import type {
  Classroom,
  ClassroomAnalytics,
  ClassroomPost,
  ClassroomServiceContract,
  CreateClassroomInput,
  JoinClassroomInput,
} from "@/types";
import { ApiError } from "./api/client";
import { CLASSROOMS } from "./data/classrooms";
import { localDelay, localStore, nowIso, uid } from "./localStore";

const CREATED_KEY = "classrooms-created";
const JOINED_KEY = "classrooms-joined";
const POSTS_KEY = "classroom-posts";

function slugCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
}

class ClassroomService implements ClassroomServiceContract {
  private all(): Classroom[] {
    const created = localStore.read<Classroom[]>(CREATED_KEY, []);
    return [...created, ...CLASSROOMS];
  }

  async list(): Promise<Classroom[]> {
    await localDelay();
    return this.all();
  }

  async getById(id: string): Promise<Classroom> {
    await localDelay(90);
    const classroom = this.all().find((item) => item.id === id);
    if (!classroom) {
      throw ApiError.of("NOT_FOUND", "Cette classroom n'existe pas ou plus.");
    }
    const extraPosts = localStore.read<Record<string, ClassroomPost[]>>(POSTS_KEY, {})[id] ?? [];
    return { ...classroom, posts: [...extraPosts, ...(classroom.posts ?? [])] };
  }

  async analytics(id: string): Promise<ClassroomAnalytics> {
    await localDelay(120);
    const classroom = await this.getById(id);
    // Aucune distribution de notes n'est extrapolée : sans copie réelle, les
    // tranches restent à zéro et la moyenne à `null`.
    return {
      totalStudents: classroom.studentsCount,
      classAverage: classroom.average,
      participationRate: 0,
      strugglingCount: 0,
      distribution: [
        { bucket: "0 – 5", count: 0 },
        { bucket: "5 – 10", count: 0 },
        { bucket: "10 – 14", count: 0 },
        { bucket: "14 – 17", count: 0 },
        { bucket: "17 – 20", count: 0 },
      ],
    };
  }

  async create(input: CreateClassroomInput): Promise<Classroom> {
    await localDelay(360);
    const fields: Record<string, string> = {};
    if (!input.name?.trim()) fields.name = "Nom de la classroom obligatoire";
    if (!input.subject?.trim()) fields.subject = "Matière obligatoire";
    if (Object.keys(fields).length > 0) {
      throw ApiError.of("VALIDATION", "Le formulaire est incomplet.", fields);
    }

    const classroom: Classroom = {
      id: uid("cls"),
      code: slugCode(),
      name: input.name.trim(),
      subject: input.subject.trim(),
      faculty: input.faculty,
      level: input.level,
      teacherName: "Vous",
      description: input.description?.trim() || "Classe créée depuis votre espace ; les contenus restent sur cet appareil.",
      studentsCount: 0,
      average: null,
      color: "#132D46",
      createdAt: nowIso(),
      members: [],
      resources: [],
      assignments: [],
      posts: [
        {
          id: uid("post"),
          authorName: "Vous",
          authorRole: "owner",
          content: `Bienvenue dans la classe ${input.name.trim()}. Les ressources et annonces seront publiées ici.`,
          createdAt: nowIso(),
          pinned: true,
          commentsCount: 0,
        },
      ],
    };

    localStore.write(CREATED_KEY, [classroom, ...localStore.read<Classroom[]>(CREATED_KEY, [])]);
    return classroom;
  }

  async join(input: JoinClassroomInput): Promise<Classroom> {
    await localDelay(280);
    const code = input.code.trim().toUpperCase();
    if (code.length < 5) {
      throw ApiError.of("VALIDATION", "Le code d'invitation comporte au moins 5 caractères.", {
        code: "Code trop court",
      });
    }
    const classroom = this.all().find((item) => item.code.toUpperCase() === code);
    if (!classroom) {
      throw ApiError.of("NOT_FOUND", "Aucune classe ne correspond à ce code. Le professeur doit d'abord créer la classe.");
    }
    const joined = localStore.read<string[]>(JOINED_KEY, []);
    localStore.write(JOINED_KEY, Array.from(new Set([...joined, classroom.id])));
    return classroom;
  }

  async leave(id: string): Promise<void> {
    await localDelay(150);
    const joined = localStore.read<string[]>(JOINED_KEY, []);
    localStore.write(
      JOINED_KEY,
      joined.filter((item) => item !== id),
    );
  }

  async addPost(classroomId: string, content: string): Promise<ClassroomPost> {
    await localDelay(240);
    if (!content.trim()) {
      throw ApiError.of("VALIDATION", "Le message ne peut pas être vide.");
    }
    const post: ClassroomPost = {
      id: uid("post"),
      authorName: "Vous",
      authorRole: "member",
      content: content.trim(),
      createdAt: nowIso(),
      pinned: false,
      commentsCount: 0,
    };
    const allPosts = localStore.read<Record<string, ClassroomPost[]>>(POSTS_KEY, {});
    localStore.write(POSTS_KEY, {
      ...allPosts,
      [classroomId]: [post, ...(allPosts[classroomId] ?? [])],
    });
    return post;
  }

  joinedIds(): string[] {
    return localStore.read<string[]>(JOINED_KEY, []);
  }
}

export const classroomService = new ClassroomService();
