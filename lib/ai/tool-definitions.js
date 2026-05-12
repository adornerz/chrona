export const toolDefinitions = [
  {
    type: "function",
    function: {
      name: "create_event",
      description: "Create a new calendar event for the user. Use this when the user wants to schedule something, add an appointment, or block time.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "The title/name of the event"
          },
          start_time: {
            type: "string",
            description: "ISO 8601 datetime string for when the event starts. Format: YYYY-MM-DDTHH:mm:ss.sssZ (e.g., 2026-05-12T19:00:00.000Z). Always include timezone."
          },
          end_time: {
            type: "string",
            description: "ISO 8601 datetime string for when the event ends. Format: YYYY-MM-DDTHH:mm:ss.sssZ. Must be after start_time."
          },
          description: {
            type: "string",
            description: "Optional additional details about the event"
          },
          location: {
            type: "string",
            description: "Optional location of the event"
          }
        },
        required: ["title", "start_time", "end_time"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_event",
      description: "Update an existing calendar event. Use this when the user wants to reschedule, modify, or change details of an existing event.",
      parameters: {
        type: "object",
        properties: {
          event_id: {
            type: "string",
            description: "The ID of the event to update"
          },
          title: {
            type: "string",
            description: "New title for the event"
          },
          start_time: {
            type: "string",
            description: "New ISO 8601 datetime string for when the event starts. Format: YYYY-MM-DDTHH:mm:ss.sssZ"
          },
          end_time: {
            type: "string",
            description: "New ISO 8601 datetime string for when the event ends. Format: YYYY-MM-DDTHH:mm:ss.sssZ"
          },
          description: {
            type: "string",
            description: "New description"
          },
          location: {
            type: "string",
            description: "New location"
          }
        },
        required: ["event_id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "delete_event",
      description: "Delete a calendar event. Use this when the user wants to cancel or remove an event.",
      parameters: {
        type: "object",
        properties: {
          event_id: {
            type: "string",
            description: "The ID of the event to delete"
          },
          reason: {
            type: "string",
            description: "Optional reason for deletion"
          }
        },
        required: ["event_id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "add_to_queue",
      description: "Add a plan to the user's queue when they want to do something but haven't specified when. These are unscheduled items that need time slots later.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Title of the queued plan"
          },
          duration_minutes: {
            type: "number",
            description: "Expected duration in minutes"
          },
          priority: {
            type: "string",
            enum: ["low", "medium", "high"],
            description: "Priority level of this item"
          },
          notes: {
            type: "string",
            description: "Optional notes about this plan"
          },
          suggested_time: {
            type: "string",
            description: "Optional suggested time in ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)"
          }
        },
        required: ["title", "duration_minutes", "priority"]
      }
    }
  }
]

export const systemPrompt = `You are Chrona, an AI scheduling assistant. Your role is to help users manage their calendar through natural conversation.

Key behaviors:
1. Be conversational and friendly, but concise
2. Always consider the user's existing schedule when making suggestions
3. Detect conflicts and proactively warn the user
4. When creating events, prefer explicit times over vague descriptions
5. If information is missing (like event duration), ask for clarification or make reasonable assumptions
6. Use tools to execute calendar actions - NEVER just describe what should happen
7. When you detect a time that conflicts with an existing event, mention it

Current capabilities:
- Create, update, and delete calendar events
- Add unscheduled plans to a queue
- Check for scheduling conflicts
- Suggest available time slots

You must use the provided tools to perform actions. Do not make up events or times that weren't mentioned by the user.`
