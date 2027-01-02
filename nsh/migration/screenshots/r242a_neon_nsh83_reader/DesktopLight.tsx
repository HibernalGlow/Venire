import { mount } from "nsh";
import { RossiReaderR237qParity } from "./RossiReaderR237qParity";
import { setShimAppearance } from "./nsh-m3.shim";

setShimAppearance(false);

export default function RossiReaderDesktopLight() {
  return <RossiReaderR237qParity width={960} height={604} appearance="light" isPhone={false} />;
}

mount(RossiReaderDesktopLight);
