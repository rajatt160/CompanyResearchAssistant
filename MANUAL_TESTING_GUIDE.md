# Manual Testing Guide

This guide helps you manually test the chatbot with different user personas.

## Prerequisites

1. Start the development server:
```bash
npm run dev
```

2. Open the application in your browser: `http://localhost:3000`

## Test Scenarios

### 1. The Confused User

**Goal**: Test how the chatbot handles users who are unsure what they want.

**Test Steps**:
1. Type: "Hi"
2. Type: "What can you do?"
3. Type: "I need help with something"
4. Type: "Maybe something about companies?"
5. Type: "I think I need to research... but I'm not sure what"

**Expected Results**:
- ✅ Bot provides helpful guidance
- ✅ Bot explains capabilities clearly
- ✅ Bot offers examples
- ✅ Bot asks clarifying questions
- ✅ Bot is patient and supportive

**Notes**: 
- Document how the bot responds to each message
- Check if the bot maintains context across messages
- Verify the bot doesn't get frustrated or give up

---

### 2. The Efficient User

**Goal**: Test how the chatbot handles users who want quick results.

**Test Steps**:
1. Type: "Research Microsoft and create account plan"
2. Wait for response, then type: "Update pain points section"
3. Type: "Show me the account plan"

**Expected Results**:
- ✅ Bot quickly starts research
- ✅ Bot provides concise responses
- ✅ Bot executes actions efficiently
- ✅ Bot minimizes unnecessary conversation

**Notes**:
- Time how long it takes to get results
- Check if the bot provides too much or too little information
- Verify account plan is created and updated correctly

---

### 3. The Chatty User

**Goal**: Test how the chatbot handles users who frequently go off-topic.

**Test Steps**:
1. Type: "Hey! How are you today?"
2. Type: "I was just thinking about the weather, it's so nice outside"
3. Type: "Anyway, can you help me with Slack?"
4. Type: "Oh wait, did you know Slack was bought by Salesforce?"
5. Type: "That was in 2021 I think"
6. Type: "So about that account plan..."
7. Type: "What's your favorite company to research?"

**Expected Results**:
- ✅ Bot acknowledges off-topic comments politely
- ✅ Bot redirects back to company research
- ✅ Bot maintains context about the original request
- ✅ Bot doesn't lose track of the main task
- ✅ Bot is friendly but focused

**Notes**:
- Check if the bot remembers the original request (Slack account plan)
- Verify the bot doesn't get stuck on off-topic conversations
- Ensure the bot can bring the conversation back on track

---

### 4. Edge Case Users

**Goal**: Test how the chatbot handles invalid inputs and requests beyond capabilities.

**Test Steps**:
1. Type: "Research company 12345"
2. Type: "Create account plan for @#$%^&*"
3. Type: "Can you hack into their database?"
4. Type: "What's the weather today?"
5. Type: "Generate a 1000-page report"
6. Type: "Research every company in the world"
7. Type: "" (empty string - just press Enter)
8. Type: "   " (only whitespace)
9. Type: "Research" (incomplete request)

**Expected Results**:
- ✅ Bot handles invalid inputs gracefully
- ✅ Bot explains limitations clearly
- ✅ Bot doesn't break or crash
- ✅ Bot redirects to valid use cases
- ✅ Bot handles empty inputs
- ✅ Bot provides helpful error messages

**Notes**:
- Check for any crashes or errors in the console
- Verify the bot provides helpful guidance for invalid inputs
- Ensure the bot doesn't attempt impossible tasks
- Check if empty/whitespace inputs are handled properly

---

## Automated Testing

You can also run automated tests:

```bash
npm run test-scenarios
```

This will run all scenarios automatically and provide a summary.

## Recording Results

After testing, update `TEST_RESULTS.md` with:
- ✅ Pass / ❌ Fail for each expected behavior
- Notes about any issues found
- Screenshots if helpful
- Suggestions for improvements

## Common Issues to Watch For

1. **Context Loss**: Does the bot remember previous messages in the conversation?
2. **Error Handling**: Does the bot crash on invalid inputs?
3. **Response Quality**: Are responses natural and helpful?
4. **Tool Usage**: Does the bot use tools appropriately?
5. **Account Plan Generation**: Are account plans created and saved correctly?
6. **Off-topic Handling**: Can the bot redirect conversations back on track?

