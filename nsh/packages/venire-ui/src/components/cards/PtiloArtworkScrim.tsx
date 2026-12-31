import { View } from "nsh";

/** A non-interactive cover layer. Let NSH cache the background across cards
 * instead of allocating and replaying a device-resolution Canvas per cover. */
export function PtiloArtworkScrim(props: { readonly stops: string }) {
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: "none",
        backgroundImage: `linear-gradient(180deg, ${props.stops})`,
      }}
    />
  );
}
