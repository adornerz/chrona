#!/usr/bin/env node

/**
 * Test Queue Item Flow
 * 
 * Tests:
 * 1. Add item to queue via AI
 * 2. Create event via AI - should auto-remove from queue
 * 3. Verify queue item is marked as scheduled
 */

import 'dotenv/config'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3000'
const TEST_USER_ID = 'test-user-queue-flow'

async function chatRequest(message) {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: TEST_USER_ID,
      message
    })
  })

  const data = await response.json()
  return data
}

async function getQueue() {
  const response = await fetch(`${API_BASE}/api/queue?userId=${TEST_USER_ID}`)
  const data = await response.json()
  return data.queue || []
}

async function getEvents() {
  const response = await fetch(`${API_BASE}/api/events?userId=${TEST_USER_ID}`)
  const data = await response.json()
  return data.events || []
}

async function runTest() {
  console.log('🧪 Testing Queue Item Auto-Removal Flow\n')
  console.log('=' .repeat(60))
  
  // Step 1: Add item to queue
  console.log('\n📝 Step 1: Adding item to queue...')
  const addResponse = await chatRequest('I need to schedule a dentist appointment sometime, probably 1 hour')
  console.log('AI Response:', addResponse.message)
  console.log('Actions:', addResponse.actions_executed)
  
  // Check queue
  let queue = await getQueue()
  console.log(`\n📋 Queue now has ${queue.length} item(s)`)
  if (queue.length > 0) {
    console.log('  -', queue[0].title, `(${queue[0].duration_minutes} min)`)
  }
  
  // Step 2: Create event with similar name
  console.log('\n📅 Step 2: Scheduling the dentist appointment...')
  const scheduleResponse = await chatRequest('Schedule dentist appointment tomorrow at 2pm')
  console.log('AI Response:', scheduleResponse.message)
  console.log('Actions:', scheduleResponse.actions_executed)
  if (scheduleResponse.warnings) {
    console.log('⚠️  Warnings:', scheduleResponse.warnings)
  }
  
  // Check queue again
  queue = await getQueue()
  console.log(`\n📋 Queue now has ${queue.length} item(s)`)
  if (queue.length === 0) {
    console.log('✅ SUCCESS: Queue item was automatically removed!')
  } else {
    console.log('❌ FAILED: Queue item still exists')
    console.log('Remaining items:', queue.map(i => i.title))
  }
  
  // Check events
  const events = await getEvents()
  console.log(`\n📆 Events: ${events.length} total`)
  events.forEach(event => {
    console.log('  -', event.title, 'at', new Date(event.start_time).toLocaleString())
  })
  
  console.log('\n' + '='.repeat(60))
  console.log('✅ Test completed!\n')
}

runTest().catch(error => {
  console.error('❌ Test failed:', error.message)
  process.exit(1)
})
