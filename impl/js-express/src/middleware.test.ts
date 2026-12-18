import type { Policy as PolicyV0 } from "@ot-engtools/keycard"
import { PolicyError, PolicyErrorType } from "@ot-engtools/keycard"
import type { AnyPolicy, AnyPolicyCheck } from "@ot-engtools/keycard/v1"
import {
  createAction,
  createSubject,
  PolicyBuilder as PolicyBuilderV1,
  PolicyError as PolicyErrorV1,
  PolicyNotFoundError,
} from "@ot-engtools/keycard/v1"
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
    const { res } = await run(keycardErrorHandler(), new PolicyError("no", {}))
    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith({ error: "no" })
  })

  it("responds 404 for not-found errors", async () => {
    const { res } = await run(keycardErrorHandler(), new PolicyError("gone", { errorType: PolicyErrorType.NotFound }))
    expect(res.status).toHaveBeenCalledWith(404)
  })

  it("uses custom callbacks", async () => {
    const onForbidden = vi.fn()
    const onNotFound = vi.fn()
    const handler = keycardErrorHandler({ onForbidden, onNotFound })
    await run(handler, new PolicyError("x", { errorType: PolicyErrorType.NotFound }))
    await run(handler, new PolicyError("y", {}))
    expect(onNotFound).toHaveBeenCalledOnce()
    expect(onForbidden).toHaveBeenCalledOnce()
  })

  it("forwards other errors", async () => {
    const err = new Error("boom")
    const { next } = await run(keycardErrorHandler(), err)
    expect(next).toHaveBeenCalledWith(err)
  })

  it("handles v1 errors, ignoring those without an errorType", async () => {
    const handler = keycardErrorHandler()
    const nf = await run(handler, new PolicyNotFoundError("gone"))
    expect(nf.res.status).toHaveBeenCalledWith(404)
    const forbidden = await run(handler, new PolicyErrorV1("no", { errorType: "Forbidden" }))
    expect(forbidden.res.status).toHaveBeenCalledWith(403)
    const other = new PolicyErrorV1("not a denial")
    expect((await run(handler, other)).next).toHaveBeenCalledWith(other)
  })
})

describe("createPolicyCheckMiddleware", () => {
  const next = vi.fn()
  const call = async (policy: AnyPolicy, check: AnyPolicyCheck<AnyPolicy>): Promise<void> => {
    await createPolicyCheckMiddleware({ getPolicy: () => policy })({ require: check })(
      {} as Request,
      {} as Response,
      next as NextFunction,
    )
  }

  const read = createAction("read")
  const doc = createSubject("doc")
  const v1Policy = (allow: boolean) => {
    const builder = new PolicyBuilderV1<typeof read, typeof doc>()
    return (allow ? builder.allow(read, doc) : builder).build()
  }
  const v0Policy = (allow: boolean): PolicyV0 => ({
    can: () => allow,
    cannot: () => !allow,
    require: vi.fn(),
    requireOrForbidden: vi.fn(),
    requireOrNotFound: vi.fn(),
    filterAccessible: vi.fn(),
  })

  it("passes when a v1 or v0 policy allows", async () => {
    await call(v1Policy(true), [read, doc])
    await call(v0Policy(true), ["read", { type: "doc" } as never])
    expect(next).toHaveBeenCalledTimes(2)
  })

  it("throws a v1 PolicyError for a denying v1 policy", async () => {
    const err = await call(v1Policy(false), [read, doc]).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(PolicyErrorV1)
    expect(err).toHaveProperty("errorType", "Forbidden")
  })

  it("throws a v0 PolicyError for a denying v0 policy", async () => {
    const err = await call(v0Policy(false), ["read", { type: "doc" } as never]).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(PolicyError)
  })
})
