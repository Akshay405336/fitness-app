export interface DomainErrorDetail {
  field: string;
  message: string;
  code?: string;
}

export abstract class DomainException extends Error {
  public readonly code: string;
  public readonly details?: DomainErrorDetail[];

  protected constructor(code: string, message: string, details?: DomainErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
