import { type DomainEvent } from './domain-event';
import { Entity } from './entity';

export abstract class AggregateRoot<TProps, TId extends string = string> extends Entity<
  TProps,
  TId
> {
  private readonly _domainEvents: DomainEvent[] = [];

  get domainEvents(): readonly DomainEvent[] {
    return this._domainEvents;
  }

  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event);
  }

  public pullDomainEvents(): DomainEvent[] {
    const events = [...this._domainEvents];
    this._domainEvents.length = 0;
    return events;
  }

  public clearDomainEvents(): void {
    this._domainEvents.length = 0;
  }
}
