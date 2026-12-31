// Standalone integration fixture. Only a real host with venire-reader can run it.
import { cleanup, mount, nativeComponent, nativeModule, signal, Text, View } from "nsh";
import { src } from "./clip";

interface Api {
  mediaAttach(input:Record<string,unknown>):number;
  mediaControl(ticket:number,command:Record<string,unknown>):void;
  mediaReaderVisible(open:boolean):void;
  mediaStatus(ticket:number):string;
  mediaDetach(ticket:number):void;
}
const Picture = nativeComponent<{ticket:number},{}>("dev.venire/media",{props:["ticket"],events:[]});
const { Reader } = nativeModule<{Reader:Api}>("venire-reader");
function App(){
  const media = {mediaKey:"test-clock",src,muted:true,repeat:true};
  const detail=Reader.mediaAttach({...media,owner:"detail"});
  const reader=signal(0);
  const status=signal("");
  const timer=setInterval(()=>{
    const ticket=reader() || detail;
    const raw=Reader.mediaStatus(ticket);
    const p=JSON.parse(raw);
    if (!p?.ready || p.error) return;
    const stale=!!reader() && Reader.mediaStatus(detail)!=="null";
    status.set([reader()?"reader":"detail",p.instance,p.currentTimeSec,p.playing,stale].join("|"));
  },80);
  cleanup(()=>{
    clearInterval(timer);
    if (reader()) {Reader.mediaDetach(reader()); Reader.mediaReaderVisible(false);}
    Reader.mediaDetach(detail);
  });
  const transfer=()=>{
    status.set("");
    if (reader()) {
      Reader.mediaDetach(reader());
      Reader.mediaReaderVisible(false);
      reader.set(0);
    } else {
      Reader.mediaReaderVisible(true);
      reader.set(Reader.mediaAttach({...media,owner:"reader"}));
      Reader.mediaControl(detail,{type:"seek",positionMs:0});
    }
  };
  return <View class="flex-1">
    <View class="flex-1" testID="surface" onPress={transfer}>
      {reader()?<Picture class="flex-1" ticket={reader()}/>:<Picture class="flex-1" ticket={detail}/>}
    </View>
    <Text>{status()}</Text>
    <View testID="pause" onPress={()=>Reader.mediaControl(reader()||detail,{type:"pause"})}><Text>Pause</Text></View>
  </View>;
}
mount(App);
