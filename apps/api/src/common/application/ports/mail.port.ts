export interface SendMailInput {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  replyTo?: string;
}

export interface SendMailResult {
  messageId: string;
}

export interface MailPort {
  send(input: SendMailInput): Promise<SendMailResult>;
}
