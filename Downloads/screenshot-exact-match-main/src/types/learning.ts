export type LearningState = "not-started" | "learning" | "practising" | "developing" | "mastered";

export interface LearningSession {
  id: string;
  topic: string;
  subject: string;
  updatedAt: string;
  state: LearningState;
}

export type ServiceResult<T> =
  | { status: "success"; data: T }
  | { status: "unavailable"; reason: string }
  | { status: "error"; message: string };

export interface LearningService {
  listSessions(): Promise<ServiceResult<LearningSession[]>>;
}
