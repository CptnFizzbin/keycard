/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ComplexPolicyCheck, Policy } from "@cptn-fizzbin/keycard-js-core"
import {
  createAction,
  createSubject,
  PolicyBuilder,
  PolicyError,
  PolicyErrorType,
  PolicyForbiddenError,
  PolicyNotFoundError,
} from "@cptn-fizzbin/keycard-js-core"
import type { NextFunction, Request, Response } from "express"
import { describe, expect, it, vi } from "vitest"

import { createPolicyCheckMiddleware, keycardErrorHandler } from "./middleware.ts"

const run = (handler: ReturnType<typeof keycardErrorHandler>, err: unknown) => {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }
  const next = vi.fn()
  return Promise.resolve(handler(err, {} as Request, res as Partial<Response> as Response, next as NextFunction))
    .then(() => ({ res, next }))
}

describe("keycardErrorHandler", () => {
  it("responds 403 for forbidden errors", async () => {
    const { res } = await run(keycardErrorHandler(), new PolicyForbiddenError("no"))
    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith({ error: "no" })
  })

  it("responds 404 for not-found errors", async () => {
    const { res } = await run(keycardErrorHandler(), new PolicyNotFoundError("gone"))
    expect(res.status).toHaveBeenCalledWith(404)
  })

  it("responds 403 for a custom errorType", async () => {
    const { res } = await run(keycardErrorHandler(), new PolicyError("no", { errorType: "Custom" }))
    expect(res.status).toHaveBeenCalledWith(403)
  })

  it("uses custom callbacks", async () => {
    const onForbidden = vi.fn()
    const onNotFound = vi.fn()
    const handler = keycardErrorHandler({ onForbidden, onNotFound })
    await run(handler, new PolicyError("x", { errorType: PolicyErrorType.NotFound }))
    await run(handler, new PolicyError("y", { errorType: PolicyErrorType.Forbidden }))
    expect(onNotFound).toHaveBeenCalledOnce()
    expect(onForbidden).toHaveBeenCalledOnce()
  })

  it("forwards errors a callback throws", async () => {
    const thrown = new Error("callback failed")
    const handler = keycardErrorHandler({
      onForbidden: () => {
        throw thrown
      },
    })
    const { next } = await run(handler, new PolicyForbiddenError("no"))
    expect(next).toHaveBeenCalledWith(thrown)
  })

  it("forwards non-policy errors", async () => {
    const err = new Error("boom")
    const { next } = await run(keycardErrorHandler(), err)
    expect(next).toHaveBeenCalledWith(err)
  })

  it("forwards policy errors without an errorType", async () => {
    const err = new PolicyError("not a denial")
    const { res, next } = await run(keycardErrorHandler(), err)
    expect(next).toHaveBeenCalledWith(err)
    expect(res.status).not.toHaveBeenCalled()
  })
})

describe("createPolicyCheckMiddleware", () => {
  const read = createAction("read")
  const doc = createSubject("doc")

  type DocPolicy = Policy<typeof read, typeof doc>

  const buildPolicy = (allow: boolean): DocPolicy => {
    const builder = new PolicyBuilder<typeof read, typeof doc>()
    return (allow ? builder.allow(read, doc) : builder).build()
  }

  const call = async (
    policy: DocPolicy,
    require: ComplexPolicyCheck<DocPolicy> | ((req: Request) => ComplexPolicyCheck<DocPolicy>),
    options: { errorType?: string, errorMessage?: string } = {},
  ) => {
    const next = vi.fn()
    await createPolicyCheckMiddleware({ getPolicy: () => policy })({ require, ...options })(
      {} as Request,
      {} as Response,
      next as NextFunction,
    )
    return next
  }

  it("calls next when the policy allows", async () => {
    const next = await call(buildPolicy(true), [read, doc])
    expect(next).toHaveBeenCalledOnce()
  })

  it("derives the check from the request when require is a function", async () => {
    const require = vi.fn(() => [read, doc] as ComplexPolicyCheck<DocPolicy>)
    const next = await call(buildPolicy(true), require)
    expect(require).toHaveBeenCalledOnce()
    expect(next).toHaveBeenCalledOnce()
  })

  it("throws a PolicyForbiddenError when the policy denies", async () => {
    const err = await call(buildPolicy(false), [read, doc]).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(PolicyForbiddenError)
    expect(err).toHaveProperty("message", "Permission denied")
  })

  it("throws with the configured errorType and errorMessage", async () => {
    const err = await call(buildPolicy(false), [read, doc], {
      errorType: PolicyErrorType.NotFound,
      errorMessage: "No such doc",
    }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(PolicyNotFoundError)
    expect(err).toHaveProperty("message", "No such doc")
  })
})
