# Queue Actions Implementation

## Overview

Implemented full functionality for queue item management, including automatic removal of queue items when events are scheduled through the AI chat.

## Changes Made

### 1. Backend API Endpoints

#### `/app/api/queue/[id]/route.js` (NEW)
- **DELETE**: Remove a queue item
- **PATCH**: Update queue item status (mark as scheduled)

#### `/app/api/queue/schedule/route.js` (NEW)
- **POST**: Schedule a queue item by creating an event and marking it as scheduled
- Validates event data using Zod
- Creates event in database
- Marks queue item as scheduled with event ID

### 2. Queue Service Updates

#### `lib/services/queue-service.js`

Added new function:

```javascript
export async function findAndMarkMatchingQueueItem(userId, eventTitle, eventId)
```

**Purpose**: Automatically find and mark queue items as scheduled when an event with a matching title is created.

**Logic**:
- Searches for pending queue items with similar titles (case-insensitive partial match)
- If found, marks the first match as scheduled
- Links the event ID to the queue item
- Returns match status

### 3. Chat API Integration

#### `app/api/chat/route.js`

Added automatic queue item removal when creating events:

```javascript
case 'create_event':
  // ... existing conflict checking ...
  executionResult = await createEvent(userId, validatedArgs)
  
  // NEW: Auto-remove from queue
  if (executionResult.success && executionResult.data) {
    const queueResult = await findAndMarkMatchingQueueItem(
      userId,
      validatedArgs.title,
      executionResult.data.id
    )
    
    if (queueResult.success && queueResult.matched) {
      console.log('Automatically removed matching queue item')
    }
  }
  break
```

### 4. Frontend Queue Page

#### `app/queue/page.jsx`

**Added State Management**:
- `schedulingId`: Track which item is being scheduled
- `deletingId`: Track which item is being deleted

**Added Functions**:

1. **`handleSchedule(item)`**
   - Schedules a queue item
   - Uses suggested_time or defaults to tomorrow
   - Calls `/api/queue/schedule`
   - Removes item from UI on success
   - Triggers global refresh event

2. **`handleRemove(itemId)`**
   - Removes item from queue
   - Calls DELETE `/api/queue/[id]`
   - Updates UI immediately

3. **`handleScheduleAll()`**
   - Schedules all queue items sequentially
   - 1 second delay between each to avoid rate limiting

4. **`handleClearQueue()`**
   - Shows confirmation dialog
   - Removes all items from queue

**Updated UI**:
- "Schedule" button now functional with loading state
- "X" button removes items with loading state
- "..." (More) button shows placeholder for future options
- "Schedule All" button with disabled states
- "Clear Queue" button with confirmation

## User Flow Examples

### Scenario 1: AI Creates Event from Queue Item

1. User has "Lunch with Sarah" in queue
2. User says: "Schedule lunch with Sarah tomorrow at 1pm"
3. AI creates event
4. Backend automatically removes "Lunch with Sarah" from queue
5. Both Schedule and Queue pages update via refresh event

### Scenario 2: Manual Schedule from Queue

1. User goes to Queue page
2. Clicks "Schedule" on a queue item
3. System creates event using suggested_time or tomorrow
4. Item removed from queue
5. Schedule page shows new event

### Scenario 3: Remove from Queue

1. User clicks "X" on a queue item
2. Confirmation happens via immediate removal
3. Item deleted from database
4. UI updates instantly

### Scenario 4: Bulk Actions

1. User clicks "Schedule All"
2. Each item scheduled sequentially
3. Events created with smart timing
4. All items removed from queue

## Technical Details

### Matching Logic

Queue items are matched to events using **case-insensitive partial title matching**:

```sql
SELECT * FROM queue_items 
WHERE user_id = ? 
  AND status = 'pending' 
  AND LOWER(title) LIKE LOWER('%event_title%')
ORDER BY created_at ASC
LIMIT 1
```

This allows:
- "lunch" to match "Lunch with Sarah"
- "meeting" to match "Team Meeting"
- Flexible natural language matching

### Status Flow

```
pending → scheduled (with event_id)
pending → deleted
```

Once scheduled, items are filtered out from the queue view (status != 'pending').

### Error Handling

- All API calls wrapped in try-catch
- Loading states prevent duplicate actions
- User feedback via error messages
- Failed actions don't corrupt UI state

## Testing Checklist

- [ ] Create event via AI chat - verify queue item removed if matching title exists
- [ ] Click "Schedule" on queue item - verify event created and item removed
- [ ] Click "X" on queue item - verify item deleted
- [ ] Click "Schedule All" - verify all items scheduled sequentially
- [ ] Click "Clear Queue" - verify confirmation and all items deleted
- [ ] Test with no suggested_time - verify default to tomorrow
- [ ] Test with suggested_time - verify uses provided time
- [ ] Test loading states - verify buttons disabled during operations
- [ ] Test error states - verify error messages shown
- [ ] Test empty queue - verify action buttons disabled

## Files Modified

1. `lib/services/queue-service.js` - Added `findAndMarkMatchingQueueItem()`
2. `app/api/chat/route.js` - Auto-remove queue items on event creation
3. `app/queue/page.jsx` - Full button functionality
4. `app/api/queue/[id]/route.js` - NEW: Delete/update endpoint
5. `app/api/queue/schedule/route.js` - NEW: Schedule endpoint

## Next Steps (Future Enhancements)

1. **Edit Queue Item**: Allow editing title, duration, priority, notes
2. **Custom Time Picker**: Let user choose specific time when scheduling
3. **Priority-based Scheduling**: Auto-schedule based on priority and availability
4. **Undo Action**: Allow undoing accidental deletions
5. **Batch Time Selection**: Smart scheduling for "Schedule All" based on calendar gaps
6. **Queue Item Details Dialog**: Full view with all metadata
7. **Drag to Schedule**: Drag queue items to schedule view
