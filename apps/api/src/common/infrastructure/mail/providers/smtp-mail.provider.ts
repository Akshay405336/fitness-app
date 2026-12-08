import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { type Transporter } from 'nodemailer';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import {
  type MailPort,
  type SendMailInput,
  type SendMailResult,
} from '@/common/application/ports/mail.port';
import { type MailConfig } from '@/config/mail.config';

@Injectable()
export class SmtpMailProvider implements MailPort {
  private readonly config: MailConfig;
  private readonly transporter: Transporter | null;

  constructor(configService: ConfigService) {
    this.config = configService.getOrThrow<MailConfig>('mail');

    if (this.config.enabled && this.config.host) {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        ...(this.config.user && this.config.password
          ? {
              auth: {
                user: this.config.user,
                pass: this.config.password,
              },
            }
          : {}),
      });
    } else {
      this.transporter = null;
    }
  }

  async send(input: SendMailInput): Promise<SendMailResult> {
    if (!this.config.enabled || !this.transporter || !this.config.from) {
      throw new DependencyUnavailableException(
        'Email delivery is disabled. Set MAIL_ENABLED=true and configure SMTP settings.',
      );
    }

    const info = await this.transporter.sendMail({
      from: this.config.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      replyTo: input.replyTo,
    });

    return {
      messageId: info.messageId,
    };
  }
}
