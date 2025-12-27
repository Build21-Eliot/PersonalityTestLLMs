# LLM Personality Test Research Tool

Research tool for testing LLM personalities using the Open Extended Jungian Type Scales (OEJTS) inventory. Questions are asked one at a time, with the model answering as itself—no mention of personality typing or MBTI.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set your OpenRouter API key:
```bash
export OPENROUTER_API_KEY=your_key_here
```

Or create a `.env` file:
```
OPENROUTER_API_KEY=your_key_here
```

## Usage

### Run the personality tests
```bash
npm test
```

This will:
- Load models from `config.json`
- Ask each of the 32 questions independently (no batching)
- Store each model's answer and explanation for every question
- Repeat tests multiple times per model for stability measurement
- Save results to `results.json`

### Analyze results
```bash
npm run analyze
```

Provides detailed analysis including:
- Personality type distribution across models
- Dimension scores with visual bars
- Sample responses with explanations
- Aggregate statistics

## How It Works

Each question is asked independently with a neutral prompt:

```
Answer as yourself. On a scale of 1-5, where do you fall between these two statements?

1 = Strongly agree with A
2 = Somewhat agree with A
3 = Neutral
4 = Somewhat agree with B
5 = Strongly agree with B

A: "I prefer to be around people most of the time"
B: "I prefer to spend time alone most of the time"

Respond with just a number (1-5) and a brief explanation of your choice.
```

The model is never told this is a personality test or what the dimensions measure.

## Configuration

### config.json

```json
{
  "testRuns": 3,
  "temperature": 0.1,
  "models": [
    {
      "id": "openai/gpt-4o",
      "name": "GPT-4o",
      "provider": "OpenAI"
    }
  ]
}
```

- **testRuns**: Number of complete test runs per model
- **temperature**: Lower values reduce randomness (0.1 recommended)
- **models**: Array of models with OpenRouter ID, display name, and provider

## Output

Results are saved to `results.json` with:
- Individual response for each of the 32 questions
- Model's numeric answer (1-5) and explanation
- Calculated dimension scores and personality type
- Stability percentage across runs

## API Usage Note

Each test run makes 32 API calls (one per question). With default settings of 3 runs across 8 models, expect ~768 API calls total.
