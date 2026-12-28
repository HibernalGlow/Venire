declare module "venire-ptilo-native" {
  export const PtiloBackend: {
    backendStatus(): string;
    dispatchJson(method: string, payload: string): Promise<string>;
  };
}
