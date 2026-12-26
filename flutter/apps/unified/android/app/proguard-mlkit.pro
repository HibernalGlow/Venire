# Firebase Components / ML Kit discover ComponentRegistrar implementations from
# manifest metadata and instantiate them via Class.forName(...).getDeclaredConstructor().
# firebase-components:16.1.0 only keeps the class name without `<init>()`, so R8
# full mode strips the no-arg constructor and breaks ML Kit translation at runtime.
-keep class * implements com.google.firebase.components.ComponentRegistrar {
    <init>();
}
