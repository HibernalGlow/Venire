import { mount } from "nsh";
import { RossiReaderR237qParity } from "./RossiReaderR237qParity";
import { setShimAppearance } from "./nsh-m3.shim";

setShimAppearance(true);

export default function RossiReaderMobileDark() {
  return <RossiReaderR237qParity width={292} height={604} appearance="dark" isPhone={true} />;
}

mount(RossiReaderMobileDark);
