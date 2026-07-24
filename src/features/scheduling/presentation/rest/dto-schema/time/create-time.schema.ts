import { z } from 'zod';

export const CreateTimeSchema = z.object({
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
});

export type CreateTimeDto = z.infer<typeof CreateTimeSchema>;
