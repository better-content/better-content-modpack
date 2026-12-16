plugins {
    id("net.minecraftforge.gradle") version "6.0.54"
}
group = "com.bettercontent.test"
version = "0.1.0"
java { toolchain.languageVersion.set(JavaLanguageVersion.of(17)) }
minecraft { mappings("official", "1.20.1") }
repositories { mavenCentral() }
dependencies { minecraft("net.minecraftforge:forge:1.20.1-47.4.22") }

// Compile against the selected server's public mod APIs without packaging them.
val heatFixture by sourceSets.creating {
    compileClasspath += sourceSets.main.get().compileClasspath
    providers.gradleProperty("heatApiDir").orNull?.let { directory ->
        compileClasspath += fileTree(directory) {
            include("better-industrial-heat-*.jar", "better-manufacturing-*.jar", "create-1.20*.jar",
                "powergrid-*.jar", "pneumaticcraft-repressurized-*.jar", "ColdSweat-*.jar",
                "appliedenergistics2-*.jar", "TConstruct-*.jar", "Mantle-*.jar", "hexerei-*.jar",
                "better-drinking-water-*.jar", "better-spicy-farmers-*.jar", "kaleidoscopecookery-*.jar",
                "curios-forge-*.jar", "FarmersDelight-*.jar", "ubesdelight-*.jar")
        }
    }
}
val heatFixtureJar by tasks.registering(Jar::class) {
    archiveFileName.set("heat-fixture.jar")
    destinationDirectory.set(layout.buildDirectory.dir("heat-fixture"))
    from(heatFixture.output)
}
reobf { create("heatFixtureJar") }
