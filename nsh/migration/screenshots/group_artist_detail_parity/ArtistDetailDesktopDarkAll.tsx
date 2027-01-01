import { mount } from "nsh";
import { ArtistDetailParityScene } from "./ArtistDetailParityFixture";
function App() {
  return <ArtistDetailParityScene appearance="dark" initialTab="all" columns={4} />;
}
mount(App);
export default App;
