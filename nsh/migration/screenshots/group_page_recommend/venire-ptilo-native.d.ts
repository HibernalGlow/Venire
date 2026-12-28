declare module "venire-ptilo-native" {
  export const PtiloBackend: {
    backendStatus(): string;
    dispatchJson(method: string, payloadJson: string): Promise<string>;
  };
}
