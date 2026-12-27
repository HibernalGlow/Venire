import { mount, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Ptilo } from "ptilo-ast-native";

function App() {
  return (
    <View class="flex-1 gap-4 bg-background p-6">
      <Text class="text-foreground text-xl">Ptilo AST migration preview</Text>
      <Text class="text-muted-foreground">
        Rust core: {Ptilo.ping()}
      </Text>
      <Text class="text-muted-foreground">
        Parsed Dart files: 598. The source and call-site index is in out/.
      </Text>
    </View>
  );
}

mount(() => <Window id="ptilo-ast-preview">{App}</Window>);
