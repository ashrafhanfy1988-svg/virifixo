import fs from "node:fs";

const required = [
  "ANDROID_KEYSTORE_PATH",
  "ANDROID_KEYSTORE_PASSWORD",
  "ANDROID_KEY_ALIAS",
  "ANDROID_KEY_PASSWORD",
];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  throw new Error("Persistent Android signing is incomplete: " + missing.join(", "));
}

const gradleFile = "android/app/build.gradle";
let gradle = fs.readFileSync(gradleFile, "utf8");
const marker = "// VIRIFIXO_PERSISTENT_DEBUG_SIGNING";
if (gradle.includes(marker)) {
  console.log("Persistent VIRIFIXO signing is already configured.");
  process.exit(0);
}

gradle += `

${marker}
android {
    signingConfigs {
        virifixoPersistentDebug {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.virifixoPersistentDebug
        }
    }
}
`;
fs.writeFileSync(gradleFile, gradle);
console.log("Persistent debug signing configured without writing secrets into source files.");
