export class ApiEndpoints {
  private static readonly AUTH = '/auth';
  private static readonly USER = '/user';
  private static readonly EVENTS = '/events';
  private static readonly PARTICIPANTS = '/participants';
  private static readonly GROUPS = '/groups';
  private static readonly CUSTOM_FIELDS = '/custom-participant-fields';

  static readonly User = {
    me: `${this.USER}/me`,
  } as const;

  static readonly Auth = {
    refresh: `${this.AUTH}/refresh`,
    login: `${this.AUTH}/login`,
    signup: `${this.AUTH}/signup`,
    logout: `${this.AUTH}/logout`,
  } as const;

  static readonly Events = {
    getAll: `${this.EVENTS}`,
    create: `${this.EVENTS}`,
    delete: (id: string | number) => `${this.EVENTS}/${id}`,
    update: (id: string | number) => `${this.EVENTS}/${id}`,
    payments: (id: string | number) => `${this.EVENTS}/${id}/payments`,
  } as const;

  static readonly Participants = {
    getAll: `${this.PARTICIPANTS}`,
    create: `${this.PARTICIPANTS}`,
    delete: (id: string | number) => `${this.PARTICIPANTS}/${id}`,
    update: (id: string | number) => `${this.PARTICIPANTS}/${id}`,
    archive: (id: string | number) => `${this.PARTICIPANTS}/${id}/archive`,
    unarchive: (id: string | number) => `${this.PARTICIPANTS}/${id}/unarchive`,
    bulkArchive: `${this.PARTICIPANTS}/archive`,
    bulkUnarchive: `${this.PARTICIPANTS}/unarchive`,
    bulkDelete: `${this.PARTICIPANTS}/delete`,
    customFieldValues: (id: string | number) => `${this.PARTICIPANTS}/${id}/custom-field-values`,
  } as const;

  static readonly Groups = {
    getAll: `${this.GROUPS}`,
    create: `${this.GROUPS}`,
    update: (id: string) => `${this.GROUPS}/${id}`,
    bulkDelete: `${this.GROUPS}/delete`,
    members: (id: string) => `${this.GROUPS}/${id}/members`,
    member: (id: string, participantId: string | number) => `${this.GROUPS}/${id}/members/${participantId}`,
  } as const;

  static readonly CustomFields = {
    create: `${this.CUSTOM_FIELDS}`,
    update: (id: string) => `${this.CUSTOM_FIELDS}/${id}`,
    delete: (id: string) => `${this.CUSTOM_FIELDS}/${id}`,
  } as const;
}
