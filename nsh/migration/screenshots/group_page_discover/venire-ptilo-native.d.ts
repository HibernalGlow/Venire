declare module "venire-ptilo-native" {
  export interface PtiloBackendModule {
    backendStatus(): string;
    dispatchJson(method: string, paramsJson: string): Promise<string>;
    dispatchJsonSync(method: string, paramsJson: string): string;
  }
  export const PtiloBackend: PtiloBackendModule;
}
