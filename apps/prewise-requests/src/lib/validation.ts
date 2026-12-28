import { z } from "zod";
import { ACTIONS, STATUSES } from "./domain/types";

export const createRequestSchema = z.strictObject({
  title: z
    .string({ error: "Title is required" })
    .trim().min(3, "Title must be at least 3 characters").max(120, "Title must be at most 120 characters"),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description must be at most 2000 characters"),
});

export const updateDraftSchema = createRequestSchema
  .partial()
  .refine((v) => v.title !== undefined || v.description !== undefined, {
    message: "Provide a title or a description to update",
  });

export const transitionSchema = z.strictObject({
  action: z.enum(ACTIONS, { message: `action must be one of: ${ACTIONS.join(", ")}` }),
});

export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
});

export const idSchema = z.uuid({ message: "Request id must be a UUID" });

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateDraftInput = z.infer<typeof updateDraftSchema>;
