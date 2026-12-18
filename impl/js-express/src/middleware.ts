/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ComplexPolicyCheck, Policy, PolicyError } from "@cptn-fizzbin/keycard-js-core"
import { isPolicyError, PolicyErrorType, requirePermission } from "@cptn-fizzbin/keycard-js-core"
import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express"

/** Options supplied when creating a keycard middleware factory. */
export interface KeycardMiddlewareFactoryOptions<TPolicy extends Policy = Policy> {
  /** Resolves the policy to enforce, derived from the incoming request and response. */
  getPolicy: (req: Request, res: Response) => TPolicy | Promise<TPolicy>
}

/**
 * A configured middleware factory produced by {@link createPolicyCheckMiddleware}.
 * Call it with per-route options to get an Express `RequestHandler`.
 */
export interface KeycardMiddleware<TPolicy extends Policy = Policy> {
  (options: KeycardMiddlewareOptions<TPolicy>): RequestHandler
}

/** Per-route options passed to a {@link KeycardMiddleware} factory call. */
export interface KeycardMiddlewareOptions<TPolicy extends Policy = Policy> {
  /**
   * The policy check that must pass for the request to proceed: either a
   * static check, or a function that derives the check from the request and
   * response (for when the required permission depends on route parameters or
   * request body fields).
   */
  require:
    | ComplexPolicyCheck<TPolicy>
    | ((req: Request, res: Response) => ComplexPolicyCheck<TPolicy> | Promise<ComplexPolicyCheck<TPolicy>>)
  /** The `errorType` of the `PolicyError` thrown on denial. Defaults to `Forbidden`. */
  errorType?: PolicyErrorType | string
  /** Message of the `PolicyError` thrown on denial. Defaults to `"Permission denied"`. */
  errorMessage?: string
}

/**
 * Creates a reusable middleware factory bound to a single policy source.
 *
 * Each `RequestHandler` the factory returns resolves the policy for the
 * request, evaluates the route's required check against it, and throws a
 * `PolicyError` when the check fails, leaving a central error handler (such as
 * {@link keycardErrorHandler}) to turn it into an HTTP response. Errors thrown
 * while resolving the policy or the check propagate unchanged.
 *
 * @example
 * ```ts
 * const keycard = createPolicyCheckMiddleware<AppPolicy>({ getPolicy: (req) => getSessionPolicy(req) })
 * router.get("/articles/:id", keycard({ require: [read, Article] }), getArticle)
 * ```
 */
export function createPolicyCheckMiddleware<TPolicy extends Policy = Policy>(
  factoryOptions: KeycardMiddlewareFactoryOptions<TPolicy>,
): KeycardMiddleware<TPolicy> {
  return (options) => async (req, res, next) => {
    const policy = await factoryOptions.getPolicy(req, res)

    const check = typeof options.require === "function"
      ? await options.require(req, res)
      : options.require

    requirePermission(policy, check, { errorType: options.errorType, errorMessage: options.errorMessage })

    return next()
  }
}

/** Express error handler invoked for a `PolicyError`, receiving the error plus the usual request context. */
export type KeycardErrorResponder = (
  err: PolicyError,
  req: Request,
  res: Response,
  next: NextFunction,
) => void | Promise<void>

/** Options for {@link keycardErrorHandler}. */
export interface KeycardErrorHandlerOptions {
  /** Called for denials that are not `NotFound`. Defaults to responding `403` with `{ error: message }`. */
  onForbidden?: KeycardErrorResponder
  /** Called for denials whose `errorType` is `NotFound`. Defaults to responding `404` with `{ error: message }`. */
  onNotFound?: KeycardErrorResponder
}

/**
 * Creates an Express error-handling middleware that converts an access-denial
 * `PolicyError` (one with an `errorType`) into an HTTP response: `404` when its
 * `errorType` is `NotFound`, otherwise `403`. Every other error is forwarded
 * with `next(err)`.
 *
 * Register it after the routes that use {@link createPolicyCheckMiddleware}.
 */
export function keycardErrorHandler(options: KeycardErrorHandlerOptions = {}): ErrorRequestHandler {
  const onForbidden: KeycardErrorResponder = options.onForbidden
    ?? ((err, _req, res) => {
      res.status(403).json({ error: err.message })
    })
  const onNotFound: KeycardErrorResponder = options.onNotFound
    ?? ((err, _req, res) => {
      res.status(404).json({ error: err.message })
    })

  return async (err, req, res, next) => {
    if (!isPolicyError(err) || err.errorType === undefined) {
      return next(err)
    }
    try {
      await (err.errorType === PolicyErrorType.NotFound
        ? onNotFound(err, req, res, next)
        : onForbidden(err, req, res, next))
    } catch (handlerError) {
      next(handlerError)
    }
  }
}
