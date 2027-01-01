import { mount } from "nsh";
import { RossiBarsParity } from "./RossiBarsParity";
function BarsMobileDark() {
  return <RossiBarsParity width={585} height={900} appearance="dark" showThumbnailStrip />;
}
export default BarsMobileDark;
mount(BarsMobileDark);
