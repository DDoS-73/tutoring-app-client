import { AdminPages, MainPages } from '../../shared/models/pages';

export class AdminPaths {
  public static readonly participants = `/${MainPages.Admin}/${AdminPages.Participants}`;

  public static readonly groups = `/${MainPages.Admin}/${AdminPages.Groups}`;

  public static participant(id: string | number): string {
    return `${AdminPaths.participants}/${id}`;
  }

  public static group(id: string): string {
    return `${AdminPaths.groups}/${id}`;
  }
}
