// Test script for the chat API
// Run with: node scripts/test-chat.js

const CHAT_API_URL = "http://localhost:3000/api/chat"
const TEST_USER_ID = "6dd3c437-268c-415a-9ccf-d3efe25e80e1"

const testMessages = [
  "Schedule a team meeting tomorrow at 3pm for 1 hour",
  "I need to meet my friend Sarah on Friday at 7pm for dinner",
  "Add 'read design docs' to my queue, should take about 45 minutes, high priority",
  "What's on my schedule tomorrow?",
  "Cancel the team meeting",
]

async function testChat(message) {
  console.log("\n" + "=".repeat(60))
  console.log("USER:", message)
  console.log("=".repeat(60))

  try {
    const response = await fetch(CHAT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        userId: TEST_USER_ID,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      console.error("❌ Error:", data.error)
      console.error("Details:", data.details)
      return
    }

    console.log("\n🤖 CHRONA:", data.message)

    if (data.actions_executed && data.actions_executed.length > 0) {
      console.log("\n✅ Actions Executed:")
      data.actions_executed.forEach((action) => {
        console.log(
          `  - ${action.tool}:`,
          JSON.stringify(action.result, null, 2)
        )
      })
    }

    if (data.warnings && data.warnings.length > 0) {
      console.log("\n⚠️  Warnings:")
      data.warnings.forEach((warning) => {
        console.log(`  - ${warning}`)
      })
    }

    if (data.debug) {
      console.log("\n🔍 Debug Info:")
      console.log(`  Intent: ${data.debug.intent}`)
      console.log(`  Confidence: ${data.debug.confidence}`)
      console.log(`  Session: ${data.debug.session_id}`)
    }
  } catch (error) {
    console.error("❌ Request failed:", error.message)
  }
}

async function runTests() {
  console.log("🚀 Starting Chrona Chat API Tests")
  console.log("📝 Testing with user ID:", TEST_USER_ID)
  console.log(
    "\nNote: Make sure to update TEST_USER_ID with a real user UUID from your Supabase database"
  )
  console.log(
    "Also ensure your .env.local file is configured with valid credentials\n"
  )

  for (const message of testMessages) {
    await testChat(message)
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }

  console.log("\n" + "=".repeat(60))
  console.log("✨ Tests completed!")
  console.log("=".repeat(60))
}

if (process.argv[2]) {
  testChat(process.argv[2])
} else {
  runTests()
}
