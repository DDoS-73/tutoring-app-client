/** The rows of a scroll wheel. A looping wheel repeats its values so that it can keep scrolling past either end. */
export class WheelTrack {
  private static readonly LOOP_COPIES = 5;

  public readonly rows: number[];

  constructor(
    private readonly values: number[],
    private readonly max: number,
    private readonly loop: boolean
  ) {
    this.rows = loop ? Array.from({ length: WheelTrack.LOOP_COPIES }, () => values).flat() : values;
  }

  public get min(): number {
    return this.values[0];
  }

  public get lastAllowed(): number {
    return this.values[this.lastAllowedIndex];
  }

  public valueAt(row: number): number {
    return this.values[this.indexOf(row)];
  }

  public isAllowed(row: number): boolean {
    if (!this.loop && (row < 0 || row >= this.values.length)) return false;
    return this.indexOf(row) <= this.lastAllowedIndex;
  }

  public nearestAllowedRow(row: number): number {
    if (this.isAllowed(row)) return row;
    const rowsBack = this.indexOf(row) - this.lastAllowedIndex;
    const rowsForward = this.values.length - this.indexOf(row);
    return this.loop && rowsForward < rowsBack ? row + rowsForward : row - rowsBack;
  }

  /** The row in the middle copy, which leaves the most room to keep scrolling either way. */
  public homeRow(value: number): number {
    const index = this.values.indexOf(value);
    return this.loop ? index + this.values.length * Math.floor(WheelTrack.LOOP_COPIES / 2) : index;
  }

  public clampRow(row: number): number {
    return Math.min(Math.max(row, 0), this.rows.length - 1);
  }

  private get lastAllowedIndex(): number {
    return this.values.filter((value) => value <= this.max).length - 1;
  }

  private indexOf(row: number): number {
    const length = this.values.length;
    return ((row % length) + length) % length;
  }
}
