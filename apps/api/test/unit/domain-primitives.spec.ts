import { AggregateRoot } from '@/common/domain/aggregate-root';
import { type DomainEvent } from '@/common/domain/domain-event';
import { Entity } from '@/common/domain/entity';
import { ValueObject } from '@/common/domain/value-object';

interface EmailProps extends Record<string, unknown> {
  value: string;
}

class EmailAddress extends ValueObject<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  static create(value: string): EmailAddress {
    return new EmailAddress({ value: value.trim().toLowerCase() });
  }

  get value(): string {
    return this.props.value;
  }
}

class SampleEntity extends Entity<{ label: string }> {
  constructor(id: string, label: string) {
    super(id, { label });
  }
}

class SampleAggregate extends AggregateRoot<{ name: string }> {
  constructor(id: string, name: string) {
    super(id, { name });
  }

  trigger(event: DomainEvent): void {
    this.addDomainEvent(event);
  }
}

describe('Shared domain primitives', () => {
  it('checks value object equality structurally', () => {
    const a = EmailAddress.create('Admin@Fitness.dev');
    const b = EmailAddress.create('admin@fitness.dev');
    const c = EmailAddress.create('other@fitness.dev');

    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
    expect(a.equals(null)).toBe(false);
  });

  it('checks entity equality by identity', () => {
    const first = new SampleEntity('id-1', 'Alpha');
    const sameId = new SampleEntity('id-1', 'Beta');
    const differentId = new SampleEntity('id-2', 'Alpha');

    expect(first.equals(sameId)).toBe(true);
    expect(first.equals(differentId)).toBe(false);
  });

  it('collects and pulls domain events from aggregate roots', () => {
    const aggregate = new SampleAggregate('agg-1', 'Test');
    const event: DomainEvent = {
      eventName: 'SampleTriggered',
      occurredAt: new Date(),
      aggregateId: 'agg-1',
    };

    aggregate.trigger(event);
    expect(aggregate.domainEvents).toHaveLength(1);

    const pulled = aggregate.pullDomainEvents();
    expect(pulled).toEqual([event]);
    expect(aggregate.domainEvents).toHaveLength(0);
  });
});
