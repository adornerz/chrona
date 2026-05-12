import { z } from 'zod'

const isoDateString = z.string().refine(
  (val) => {
    try {
      const date = new Date(val)
      return !isNaN(date.getTime())
    } catch {
      return false
    }
  },
  { message: "Must be a valid datetime string" }
).transform((val) => {
  const date = new Date(val)
  return date.toISOString()
})

export const createEventSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  start_time: isoDateString,
  end_time: isoDateString,
  description: z.string().max(1000).optional(),
  location: z.string().max(200).optional()
}).refine(
  (data) => {
    const start = new Date(data.start_time)
    const end = new Date(data.end_time)
    return end > start
  },
  {
    message: "End time must be after start time",
    path: ["end_time"]
  }
)

export const updateEventSchema = z.object({
  event_id: z.string().uuid("Invalid event ID"),
  title: z.string().min(1).max(200).optional(),
  start_time: isoDateString.optional(),
  end_time: isoDateString.optional(),
  description: z.string().max(1000).optional(),
  location: z.string().max(200).optional()
}).refine(
  (data) => {
    if (data.start_time && data.end_time) {
      const start = new Date(data.start_time)
      const end = new Date(data.end_time)
      return end > start
    }
    return true
  },
  {
    message: "End time must be after start time",
    path: ["end_time"]
  }
)

export const deleteEventSchema = z.object({
  event_id: z.string().uuid("Invalid event ID"),
  reason: z.string().max(500).optional()
})

export const addToQueueSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  duration_minutes: z.number().int().min(1).max(480, "Duration cannot exceed 8 hours"),
  priority: z.enum(["low", "medium", "high"]),
  notes: z.string().max(1000).optional(),
  suggested_time: isoDateString.optional()
})

export function validateToolCall(toolName, args) {
  const schemas = {
    create_event: createEventSchema,
    update_event: updateEventSchema,
    delete_event: deleteEventSchema,
    add_to_queue: addToQueueSchema
  }

  const schema = schemas[toolName]
  
  if (!schema) {
    return {
      success: false,
      error: `Unknown tool: ${toolName}`
    }
  }

  try {
    const validated = schema.parse(args)
    return {
      success: true,
      data: validated
    }
  } catch (error) {
    return {
      success: false,
      error: error.errors?.map(e => `${e.path.join('.')}: ${e.message}`).join(', ') || error.message
    }
  }
}
