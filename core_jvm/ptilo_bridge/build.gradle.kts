plugins {
    kotlin("jvm") version "2.4.20"
    kotlin("plugin.serialization") version "2.4.20"
    application
}

group = "org.venire.ptilo"
version = "1.0.0"

kotlin {
    jvmToolchain(17)
}

sourceSets {
    main {
        kotlin.srcDir("src/shared/kotlin")
    }
}

application {
    mainClass.set("org.venire.ptilo.bridge.PtiloDaemonMainKt")
    applicationName = "ptilo-bridge-daemon-freya-v1"
}

tasks.withType<Sync>().configureEach {
    duplicatesStrategy = DuplicatesStrategy.EXCLUDE
}

tasks.withType<Tar>().configureEach {
    duplicatesStrategy = DuplicatesStrategy.EXCLUDE
}

tasks.withType<Zip>().configureEach {
    duplicatesStrategy = DuplicatesStrategy.EXCLUDE
}

dependencies {
    implementation("org.ptilo:core-contracts:0.0.0")
    implementation("org.ptilo:core-domain:0.0.0")
    implementation("org.ptilo:core-application:0.0.0")
    implementation("org.ptilo:infra-config:0.0.0")
    implementation("org.ptilo:infra-storage:0.0.0")
    implementation("org.ptilo:infra-pixiv-network:0.0.0")
    implementation("org.ptilo:infra-booru-network:0.0.0")
    implementation("org.ptilo:infra-sync:0.0.0")
    implementation("org.ptilo:gesture-engine-core:0.0.0")
    implementation("org.ptilo:plugins-ptilo-host:0.0.0")
    implementation("org.ptilo:mcp:0.0.0")

    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.11.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")
    implementation("org.xerial:sqlite-jdbc:3.47.1.0")

    testImplementation("junit:junit:4.13.2")
}
