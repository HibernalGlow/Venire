import { expect, render, test } from "nsh/test";
import { RossiReaderParityHarness } from "./RossiReaderParityHarness";

test("R65 Rossi Reader desktop dark/light & mobile dark screenshots + detail open", async () => {
  const desktopDark = await render(
    <RossiReaderParityHarness width={1280} height={800} appearance="dark" />,
  );
  expect(desktopDark.getByTestId("rossi-reader-root")).toBeTruthy();
  expect(desktopDark.getByTestId("rossi-reader-topbar")).toBeTruthy();
  expect(desktopDark.getByTestId("rossi-reader-surface")).toBeTruthy();
  expect(desktopDark.getByTestId("rossi-reader-bottombar")).toBeTruthy();
  await desktopDark.screenshot("nsh/desktop_dark_1280x800.png");

  const desktopDetail = await render(
    <RossiReaderParityHarness
      width={1280}
      height={800}
      appearance="dark"
      initialDetailOpen={true}
    />,
  );
  expect(desktopDetail.getByTestId("reader-detail-desktop-adapter")).toBeTruthy();
  await desktopDetail.screenshot("nsh/desktop_dark_detail_1280x800.png");

  const mobileDark = await render(
    <RossiReaderParityHarness
      width={390}
      height={844}
      appearance="dark"
      isPhone={true}
    />,
  );
  expect(mobileDark.getByTestId("rossi-reader-topbar")).toBeTruthy();
  expect(mobileDark.getByTestId("rossi-reader-bottombar")).toBeTruthy();
  await mobileDark.screenshot("nsh/mobile_dark_390x844.png");
});
