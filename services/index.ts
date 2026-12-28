/**
 * Services frontend Campusly — point d'entrée unique.
 *
 * L'authentification est branchée sur le backend réel (`app/api/auth/*`).
 * Les autres modules (quiz, notifications, compositions…) gardent pour
 * l'instant un fonctionnement local explicite, sans données fictives
 * présentées comme réelles, et migreront module par module.
 */

export { authService } from "./authService";
export { userService } from "./userService";
export { examService } from "./examService";
export { quizService } from "./quizService";
export { classroomService } from "./classroomService";
export { compositionService } from "./compositionService";
export { creditService, CREDIT_COSTS } from "./creditService";
export { paymentService } from "./paymentService";
export { notificationService } from "./notificationService";
export { forumService } from "./forumService";
export { aiService } from "./aiService";
export { ApiError, apiClient, HttpApiClient } from "./api/client";
export { localStore, formatDateFr, formatRelativeFr, formatXof, localDelay } from "./localStore";
