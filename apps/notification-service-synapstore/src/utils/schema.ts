import { z } from "zod";

/**
 * NotifySchema utility.
 */
export const NotifySchema = z.object({
  websiteUrl: z.string().url(),
  title: z.string().min(1),
  message: z.string().min(1),
  content: z.string().optional(),
  image: z.string().url().optional(),
  buttons: z
    .array(
      z.object({
        label: z.string(),
        link: z.string().url().optional(),
      }),
    )
    .optional(),
  metadata: z.record(z.any()).optional(),
});

export type NotifyPayload = z.infer<typeof NotifySchema>;
