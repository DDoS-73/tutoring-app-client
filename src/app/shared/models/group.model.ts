export interface Group {
  id: string;
  name: string;
}

export class GroupUtils {
  public static filterByName(groups: Group[], rawQuery: string): Group[] {
    const query = rawQuery.toLowerCase().trim();
    if (!query) return groups;
    return groups.filter((g) => g.name.toLowerCase().includes(query));
  }
}
