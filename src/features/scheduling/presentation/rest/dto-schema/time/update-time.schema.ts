import { z } from 'zod';

export const UpdateTimeSchema = z.object({
  id: z.number(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
});

export type UpdateTimeDto = z.infer<typeof UpdateTimeSchema>;
