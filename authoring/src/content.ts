export interface LocalContent { enabled: boolean; heading: string }
// Disabled by default: importing/mounting the example adds no visible content.
export const content: LocalContent = { enabled: false, heading: 'Local TypeScript addition' };
