import { DynamoService } from "../aws/dynamoService";

const LESSONS_TABLE = process.env.DDB_LESSONS_TABLE || "LessonProgress";

export interface LessonProgress {
  userId: string;
  lessonId: string;
  completedAt: string;
  /** Total wrong attempts across the lesson, used for the coach view. */
  mistakes: number;
}

export const LessonRepository = {
  async listForUser(userId: string): Promise<LessonProgress[]> {
    return DynamoService.queryTable<LessonProgress>(
      LESSONS_TABLE,
      "userId = :u",
      { ":u": userId },
    );
  },

  async markComplete(progress: LessonProgress) {
    await DynamoService.putItem(LESSONS_TABLE, progress);
    return progress;
  },
};
