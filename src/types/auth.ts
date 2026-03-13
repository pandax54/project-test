export interface AuthenticatedState {
  user: {
    readonly uid: string;
    readonly email: string;
    readonly userId: string;
  };
}
