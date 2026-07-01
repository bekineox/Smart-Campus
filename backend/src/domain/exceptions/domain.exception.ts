/**
 * Domain-level exception base class.
 *
 * All custom application exceptions extend this so that the global
 * exception filter can distinguish intentional business-rule errors
 * from unexpected runtime failures.
 */
export class DomainException extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class InvalidStatusTransitionException extends DomainException {
  constructor(current: string, target: string, allowed: string[]) {
    super(
      `Cannot change status from ${current} to ${target}. Allowed: ${allowed.join(', ') || 'none (final state)'}`,
      'INVALID_STATUS_TRANSITION',
      400,
    );
  }
}

export class IssueNotFoundException extends DomainException {
  constructor(id: string) {
    super(
      `Issue with ID ${id} not found`,
      'ISSUE_NOT_FOUND',
      404,
    );
  }
}

export class AlreadyAffectedException extends DomainException {
  constructor() {
    super(
      'You have already marked yourself as affected for this issue',
      'ALREADY_AFFECTED',
      409,
    );
  }
}

export class NotAffectedException extends DomainException {
  constructor() {
    super(
      'You have not marked yourself as affected for this issue',
      'NOT_AFFECTED',
      404,
    );
  }
}

export class VerificationNotAllowedException extends DomainException {
  constructor() {
    super(
      'Only the author of this issue can verify resolution',
      'VERIFICATION_FORBIDDEN',
      403,
    );
  }
}

export class InvalidVerificationStatusException extends DomainException {
  constructor() {
    super(
      'Issue is not in verification status',
      'INVALID_VERIFICATION_STATUS',
      400,
    );
  }
}

export class MissingAfterPhotoException extends DomainException {
  constructor() {
    super(
      'A completion photo must be uploaded before submitting for verification',
      'MISSING_AFTER_PHOTO',
      400,
    );
  }
}

export class AssignmentForbiddenException extends DomainException {
  constructor() {
    super(
      'You can only update the status of issues assigned to you',
      'ASSIGNMENT_FORBIDDEN',
      403,
    );
  }
}
