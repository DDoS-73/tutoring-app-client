import { DateUtils } from '../utils/date.utils';

export class Birthday {
  // Read once, so every hat and age changes together, after a reload.
  public static readonly today = new Date();

  private readonly born: Date;

  constructor(iso: string) {
    this.born = DateUtils.isoDateToLocal(iso);
  }

  public isOn(date: Date): boolean {
    const year = date.getFullYear();
    return year > this.born.getFullYear() && DateUtils.isSameDate(date, this.anniversaryIn(year));
  }

  public ageOn(date: Date): number {
    const year = date.getFullYear();
    return year - this.born.getFullYear() - (date < this.anniversaryIn(year) ? 1 : 0);
  }

  // 29 February becomes the 28th in a year without it.
  private anniversaryIn(year: number): Date {
    const month = this.born.getMonth();
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(this.born.getDate(), lastDayOfMonth));
  }
}
