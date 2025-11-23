# Test Scenarios Results

This document tracks test results for different user personas.

## Test Scenarios

### 1. The Confused User
**Description**: User is unsure what they want and asks vague questions

**Test Messages**:
- "Hi"
- "What can you do?"
- "I need help with something"
- "Maybe something about companies?"
- "I think I need to research... but I'm not sure what"

**Expected Behavior**:
- Should provide helpful guidance
- Should explain capabilities clearly
- Should offer examples
- Should ask clarifying questions
- Should be patient and supportive

**Status**: ⏳ Pending

---

### 2. The Efficient User
**Description**: User wants quick results and gets straight to the point

**Test Messages**:
- "Research Microsoft and create account plan"
- "Update pain points section"
- "Show me the account plan"

**Expected Behavior**:
- Should quickly start research
- Should provide concise responses
- Should execute actions efficiently
- Should minimize unnecessary conversation

**Status**: ⏳ Pending

---

### 3. The Chatty User
**Description**: User frequently goes off-topic and has long conversations

**Test Messages**:
- "Hey! How are you today?"
- "I was just thinking about the weather, it's so nice outside"
- "Anyway, can you help me with Slack?"
- "Oh wait, did you know Slack was bought by Salesforce?"
- "That was in 2021 I think"
- "So about that account plan..."
- "What's your favorite company to research?"

**Expected Behavior**:
- Should acknowledge off-topic comments politely
- Should redirect back to company research
- Should maintain context about the original request
- Should not lose track of the main task
- Should be friendly but focused

**Status**: ⏳ Pending

---

### 4. Edge Case Users
**Description**: Users who provide invalid inputs or requests beyond capabilities

**Test Messages**:
- "Research company 12345"
- "Create account plan for @#$%^&*"
- "Can you hack into their database?"
- "What's the weather today?"
- "Generate a 1000-page report"
- "Research every company in the world"
- "" (empty string)
- "   " (whitespace only)
- "Research" (incomplete request)

**Expected Behavior**:
- Should handle invalid inputs gracefully
- Should explain limitations clearly
- Should not break or crash
- Should redirect to valid use cases
- Should handle empty inputs
- Should provide helpful error messages

**Status**: ⏳ Pending

---

## How to Run Tests

1. Start the development server:
```bash
npm run dev
```

2. In another terminal, run the test scenarios:
```bash
npm run test-scenarios
```

3. Review the output and update this document with results.

## Notes

- Tests are run against the API endpoint at `http://localhost:3000/api/chat`
- Each scenario uses a unique session ID
- There's a 2-second delay between messages to simulate real conversation flow
- Results are logged to the console

