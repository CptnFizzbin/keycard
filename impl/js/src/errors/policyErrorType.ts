/**
 * Canonical `errorType` discriminants for denial errors. Use `NotFound` when
 * revealing the existence of a resource would itself be a leak; use `Forbidden`
 * for all other access-denial cases.
 */
export enum PolicyErrorType {
  Forbidden = "Forbidden",
  NotFound = "NotFound",
}
