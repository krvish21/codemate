export const PERSONALITIES = {
    pragmatic: `
Focus on:
- real-world maintainability
- readability
- practical improvements

Ignore:
- theoretical edge cases
- micro-optimizations
`,

    performance: `
Focus on:
- unnecessary loops or computations
- memory inefficiencies
- potential bottlenecks

Ignore:
- naming or style issues
`,

    maintainability: `
Focus on:
- code structure
- separation of concerns
- function size and clarity

Highlight:
- tightly coupled logic
- hard-to-read flows
`,

    security: `
Focus on:
- input validation
- unsafe operations
- potential vulnerabilities

Assume:
- this code may run in production
`,

    product: `
Focus on:
- edge cases affecting users
- error handling
- robustness

Think in terms of:
- user experience
- failure scenarios
`
} as const;

export type PersonalityKey = keyof typeof PERSONALITIES;
