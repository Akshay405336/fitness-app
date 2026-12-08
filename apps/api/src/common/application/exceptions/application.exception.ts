export interface ApplicationErrorDetail {
  field: string;
  message: string;
  code?: string;
}

export abstract class ApplicationException extends Error {
  public readonly code: string;
  public readonly details?: ApplicationErrorDetail[];

  protected constructor(code: string, message: string, details?: ApplicationErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
