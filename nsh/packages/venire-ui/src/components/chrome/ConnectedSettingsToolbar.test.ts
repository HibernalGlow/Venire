import { expect, test } from "nsh/test";
import { ConnectedSettingsToolbar } from "./ConnectedSettingsToolbar";

const source = () => ConnectedSettingsToolbar.toString();

test("ConnectedSettingsToolbar is exported as a function component", () => {
  expect(typeof ConnectedSettingsToolbar).toBe("function");
});

test("ConnectedSettingsToolbar defaults card style to below and sort mode to latest", () => {
  const src = source();
  expect(src).toContain("initialCardStyle ?? \"below\"");
  expect(src).toContain("initialSortMode ?? \"latest\"");
  expect(src).toContain("connected-settings-toolbar");
  expect(src).toContain("connected-settings-active-summary");
  expect(src).toContain("connected-settings-card-style");
  expect(src).toContain("connected-toolbar-sort");
});

test("ConnectedSettingsToolbar defines sort items with locked disabled and guarded selection", () => {
  const src = source();
  expect(src).toContain("\"latest\"");
  expect(src).toContain("\"score\"");
  expect(src).toContain("\"random\"");
  expect(src).toContain("\"locked\"");
  expect(src).toContain("enabled: false");
  expect(src).toContain(
    "id === \"latest\" || id === \"score\" || id === \"random\"",
  );
});

test("ConnectedSettingsToolbar branches layout props on compact", () => {
  const src = source();
  expect(src).toContain("props.compact ? \"xs\" : \"s\"");
  expect(src).toContain("expand: !props.compact");
  expect(src).toContain("equalWidth: !props.compact");
});

test("ConnectedSettingsToolbar branches theme palette on isDark with dark fallback", () => {
  const src = source();
  expect(src).toContain("props.isDark ? props.isDark() : true");
  expect(src).toContain("VENIRE_EXPRESSIVE_SURFACES.dark");
  expect(src).toContain("VENIRE_EXPRESSIVE_SURFACES.light");
});

test("ConnectedSettingsToolbar avoids numberOfLines and inline svg", () => {
  const src = source();
  expect(src).not.toContain("numberOfLines");
  expect(src).not.toContain("<svg");
});
