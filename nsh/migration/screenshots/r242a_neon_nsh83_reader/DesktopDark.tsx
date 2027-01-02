import { mount } from "nsh";
import { RossiReaderR237qParity } from "./RossiReaderR237qParity";
import { setShimAppearance } from "./nsh-m3.shim";

setShimAppearance(true);

export default function RossiReaderDesktopDark() {
  return <RossiReaderR237qParity width={960} height={604} appearance="dark" isPhone={false} />;
}

mount(RossiReaderDesktopDark);
