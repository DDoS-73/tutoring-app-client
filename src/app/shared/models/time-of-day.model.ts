export class TimeOfDay {
  constructor(
    public readonly hours: number,
    public readonly minutes: number
  ) {}

  public static fromDate(date: Date): TimeOfDay {
    return new TimeOfDay(date.getHours(), date.getMinutes());
  }

  public clamp(min: TimeOfDay, max: TimeOfDay): TimeOfDay {
    if (this.totalMinutes < min.totalMinutes) return min;
    if (this.totalMinutes > max.totalMinutes) return max;
    return this;
  }

  public applyTo(date: Date): Date {
    const result = new Date(date);
    result.setHours(this.hours, this.minutes, 0, 0);
    return result;
  }

  public toString(): string {
    return [this.hours, this.minutes].map((part) => part.toString().padStart(2, '0')).join(':');
  }

  private get totalMinutes(): number {
    return this.hours * 60 + this.minutes;
  }
}
