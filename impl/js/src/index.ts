/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export type { Action, ActionsRecord, InferActions } from "./action/index.ts"
export { createAction } from "./action/index.ts"

export type { CreateSubjectOptions, InferClaims, Subject, SubjectsRecord, InferSubjects } from "./subject/index.ts"
export { createSubject } from "./subject/index.ts"

export type { Condition, Operator, OperatorsRecord, OperatorContext, OperatorResolver } from "./conditions/index.ts"
export { ConditionResolver, createOperator } from "./conditions/index.ts"

export type {
  RuleTuple,
  Meta,
  Effect,
  PolicyDefinition,
  RequireOptions,
  ComplexPolicyCheck,
  Falsy,
  PolicyActions,
  PolicyCheck,
  PolicySubjects,
  RequirePermissionOptions,
} from "./policy/index.ts"
export {
  Policy,
  requirePermission,
  requirePermissionOrForbidden,
  requirePermissionOrNotFound,
  resolveComplexCheck,
} from "./policy/index.ts"

export { PolicyBuilder } from "./builder/index.ts"

export type { KeycardConfig } from "./keycardConfig.ts"

export type { Logger } from "./lib/logger.ts"

export type { TypeMismatchInfo, PolicyErrorContext } from "./errors/index.ts"
export {
  PolicyError,
  PolicyErrorType,
  isPolicyError,
  PolicyForbiddenError,
  PolicyNotFoundError,
  PolicyLoadException,
  PolicyVersionException,
  PolicyArgumentError,
  PolicyTypeMismatchError,
} from "./errors/index.ts"
