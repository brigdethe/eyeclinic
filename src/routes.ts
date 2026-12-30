export const routePaths = ["/", "/404", "/accessibility", "/eye-care", "/eye-care/childrens-eye-care", "/eye-care/contact-lenses", "/eye-care/dry-eye-assessments", "/eye-care/eye-exams", "/eye-care/myopia-consultations", "/eyewear", "/fees", "/journal", "/journal/choosing-frames-beyond-the-mirror", "/journal/questions-to-ask-at-a-myopia-consultation", "/journal/what-to-bring-to-your-eye-exam", "/practice", "/privacy", "/terms", "/thank-you", "/visit"] as const;
export type RoutePath = typeof routePaths[number];
export interface RouteProps { path: RoutePath }
export function currentRoute(): RoutePath { const path=location.pathname.replace(/\/$/, "") || "/"; return routePaths.find(p => p === path) ?? "/404"; }
