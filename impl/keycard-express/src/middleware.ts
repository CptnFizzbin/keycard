import type { ComplexPolicyCheck as ComplexPolicyCheckV0 } from "@ot-engtools/keycard"
import {
  isPolicyError,
  PolicyError,
  PolicyErrorType,
  resolveComplexCheck,
} from "@ot-engtools/keycard"
import type { ComplexPolicyCheck as ComplexPolicyCheckV1, PolicyError as PolicyErrorV1, AnyPolicy, AnyPolicyCheck } from "@ot-engtools/keycard/v1"
import {
  isPolicyError as isPolicyErrorV1,
  Policy as PolicyV1,
  requirePermission as requirePermissionV1,
} from "@ot-engtools/keycard/v1"
import type { ErrorRequestHandler, NextFunction, RequestHandler, Request, Response } from "express"

/**
 * Options supplied when creating a keycard middleware builder.
 * @public
 */
export interface KeycardMiddlewareFactoryOptions<
  TPolicy extends AnyPolicy = AnyPolicy,
> {
  /** Resolves the policy to enforce, derived from the incoming request and response. */
  getPolicy: (req: Request, res: Response) => TPolicy | Promise<TPolicy>
}

/**
 * A configured middleware factory produced by {@link createPolicyCheckMiddleware}.
 * Call it with per-route options to get an Express `RequestHandler`.
 * @public
 */
export interface KeycardMiddleware<
  TPolicy extends AnyPolicy = AnyPolicy,
> {
  (options: KeycardMiddlewareOptions<TPolicy>): RequestHandler
}

/**
 * Per-route options passed to a {@link KeycardMiddleware} factory call.
 * @public
 */
export interface KeycardMiddlewareOptions<
  TPolicy extends AnyPolicy = AnyPolicy,
> {
  /**
   * The policy check that must pass for the request to proceed.
   * Can be a static check value or a function that derives the check from
   * the request and response (useful when the required permission depends on
   * route parameters or request body fields).
   */
  require:
    | AnyPolicyCheck<TPolicy>
    | ((req: Request, res: Response) => AnyPolicyCheck<TPolicy> | Promise<AnyPolicyCheck<TPolicy>>)
  /** The PolicyErrorType (or custom string) attached to the thrown PolicyError on denial. */
  errorType?: PolicyErrorType | string
  /** Human-readable message included in the PolicyError on denial. Defaults to `"Permission denied"`. */
  errorMessage?: string
}

/**
 * Creates a reusable keycard middleware factory bound to a single policy source.
 *
 * The returned factory accepts per-route {@link KeycardMiddlewareOptions} and
 * produces an Express `RequestHandler` that resolves the policy for each
 * request, evaluates the required check against it, and throws a
 * PolicyError if the check fails. This allows a central error handler to
 * convert the error into an appropriate HTTP response.
 *
 * Errors thrown during policy resolution or check evaluation will not be caught
 * and will be propagated as is.
 *
 * @public
 */
export function createPolicyCheckMiddleware<TPolicy extends AnyPolicy = AnyPolicy>(
  factoryOptions: KeycardMiddlewareFactoryOptions<TPolicy>,
): KeycardMiddleware<TPolicy> {
  return (options) => {
    return async (req, res, next) => {
      const policy = await factoryOptions.getPolicy(req, res)

      const check = typeof options.require === "function"
        ? await options.require(req, res)
        : options.require

      const errorMessage = options.errorMessage ?? "Permission denied"

      if (policy instanceof PolicyV1) {
        // AnyPolicyCheck narrows by policy version, which TypeScript can't follow through the generic
        requirePermissionV1(policy, check as ComplexPolicyCheckV1, { errorType: options.errorType, errorMessage })
      } else if (!resolveComplexCheck(policy, check as ComplexPolicyCheckV0)) {
        throw new PolicyError(errorMessage, { errorType: options.errorType, check: check as ComplexPolicyCheckV0 })
      }

      return next()
    }
  }
}

/**
 * Express error handler invoked for a PolicyError, receiving the error plus the usual request context.
 * @public
 */
export type KeycardErrorResponder = (
  err: PolicyError | PolicyErrorV1,
  req: Request,
  res: Response,
  next: NextFunction,
) => void | Promise<void>

/**
 * Options for {@link keycardErrorHandler}.
 * @public
 */
export interface KeycardErrorHandlerOptions {
  /** Called for denials that are not `NotFound`. Defaults to responding `403` with `{ error: message }`. */
  onForbidden?: KeycardErrorResponder
  /** Called for denials whose `errorType` is `NotFound`. Defaults to responding `404` with `{ error: message }`. */
  onNotFound?: KeycardErrorResponder
}

/**
 * Creates an Express error-handling middleware that converts a PolicyError
 * into an HTTP response: `404` when its `errorType` is `NotFound`, otherwise
 * `403`. Any other error is forwarded with `next(err)`.
 *
 * Register it after the routes that use {@link createPolicyCheckMiddleware}.
 *
 * @public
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
    if (!isPolicyError(err) && !(isPolicyErrorV1(err) && err.errorType !== undefined)) {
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
