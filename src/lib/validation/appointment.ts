import { z } from "zod";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const appointmentStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
]);

export const availabilityQuerySchema = z.object({
  doctorId: z.string().trim().min(1, "doctorId is required"),
  date: z.string().regex(DATE_REGEX, "date must be in YYYY-MM-DD format"),
});

export const createAppointmentSchema = z.object({
  doctorId: z.string().trim().min(1, "doctorId is required"),
  date: z.string().regex(DATE_REGEX, "date must be in YYYY-MM-DD format"),
  startTime: z.string().regex(TIME_REGEX, "startTime must be in HH:mm format"),
  notes: z
    .string()
    .trim()
    .max(500, "notes must be 500 characters or fewer")
    .optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED"]),
  reason: z.string().trim().max(300).optional(),
});

export type AppointmentStatusInput = z.infer<typeof appointmentStatusSchema>;
export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentStatusInput = z.infer<
  typeof updateAppointmentStatusSchema
>;
