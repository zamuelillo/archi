plugins { id("com.android.application") }

android {
    namespace = "io.github.zamuelillo.archi"
    compileSdk = 35
    defaultConfig {
        applicationId = "io.github.zamuelillo.archi"
        minSdk = 29          // Android 10: las descargas se guardan en Descargas sin pedir permisos
        targetSdk = 35
        versionCode = 3
        versionName = "0.3-prueba"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    /* La web de ../app se copia como recursos en www/ (no se duplica en el repositorio). */
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("web"))
}

val copiarWeb by tasks.registering(Sync::class) {
    from(rootProject.file("../app"))
    into(layout.buildDirectory.dir("web/www"))
}
tasks.named("preBuild") { dependsOn(copiarWeb) }

dependencies { implementation("androidx.webkit:webkit:1.12.1") }
