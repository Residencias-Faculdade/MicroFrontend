export type AuthMode = 'keycloak' | 'local';

export const AUTH_MODE: AuthMode =
  (import.meta.env.VITE_AUTH_MODE as AuthMode | undefined) ?? 'keycloak';

export const REGISTRY_URL: string =
  import.meta.env.VITE_REGISTRY_URL ?? '/microfrontends.json';
