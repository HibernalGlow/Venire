import { View } from "nsh";
export const Reader = (props: any) => <View style={props.style}>{props.children}</View>;
export const OperationBinding = {
  bind: () => () => {},
  unbind: () => {},
  resolve: () => null,
};
