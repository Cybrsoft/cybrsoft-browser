# build-android status
- state: finished (build success)
- run: https://github.com/Cybrsoft/cybrsoft-browser/actions/runs/46453614029 (attempt 1)
- commit: f7a7c1cbfc409e7a5d19f64e30c78b4af6a6ccc5
- written: 2026-11-30T16:07:45Z
- build: success
- publish: success published: https://github.com/Cybrsoft/cybrsoft-browser/releases/tag/android-v0.1.0
- last stage: done

## Machine
```
               total        used        free      shared  buff/cache   available
Mem:           15701       11208         974          39        3895        4493
Swap:          15359         100       15259
Filesystem            Size  Used Avail Use% Mounted on
/dev/mapper/cow-root  145G   70G   75G  49% /
/dev/mapper/cow-root  145G   70G   75G  49% /
-- biggest processes (RSS MB)
  10186  java
    158  Runner.Worker
    120  provjobd3185403
     61  dockerd
     56  Runner.Listener
     42  multipathd
-- memory samples (time used/total MB, swap used MB)
[mem] 15:46 885/15701 swap 0
[mem] 15:47 1345/15701 swap 0
[mem] 15:49 1132/15701 swap 0
[mem] 15:50 2102/15701 swap 0
[mem] 15:51 5580/15701 swap 0
[mem] 15:52 6548/15701 swap 0
[mem] 15:53 7998/15701 swap 0
[mem] 15:54 2160/15701 swap 0
[mem] 15:55 5013/15701 swap 0
[mem] 15:56 6556/15701 swap 0
[mem] 15:57 6360/15701 swap 0
[mem] 15:58 7281/15701 swap 194
[mem] 15:59 9527/15701 swap 164
[mem] 16:00 10404/15701 swap 164
[mem] 16:01 11121/15701 swap 163
[mem] 16:02 11424/15701 swap 163
[mem] 16:03 10611/15701 swap 162
[mem] 16:04 11092/15701 swap 160
[mem] 16:05 11101/15701 swap 159
[mem] 16:06 11135/15701 swap 159
```

## Errors (grep)
```
761: 0:22.86 Installing terser for mach using "/home/runner/.mozbuild/node/bin/node /home/runner/.mozbuild/node/bin/npm ci --loglevel=error"...
1375:> Task :components:browser-errorpages:preBuild UP-TO-DATE
1376:> Task :components:browser-errorpages:preReleaseBuild UP-TO-DATE
1377:> Task :components:browser-errorpages:mergeReleaseJniLibFolders
1378:> Task :components:browser-errorpages:mergeReleaseNativeLibs NO-SOURCE
1379:> Task :components:browser-errorpages:copyReleaseJniLibsProjectOnly
3033:> Task :components:browser-errorpages:generateReleaseResources
3034:> Task :components:browser-errorpages:packageReleaseResources
3035:> Task :components:browser-errorpages:processReleaseNavigationResources
3036:> Task :components:browser-errorpages:parseReleaseLocalResources
3037:> Task :components:browser-errorpages:generateReleaseRFile
3038:> Task :components:browser-errorpages:compileReleaseKotlin
3039:> Task :components:browser-errorpages:javaPreCompileRelease
3040:> Task :components:browser-errorpages:compileReleaseJavaWithJavac NO-SOURCE
3041:> Task :components:browser-errorpages:mergeReleaseGeneratedProguardFiles
3042:> Task :components:browser-errorpages:exportReleaseConsumerProguardFiles
3479:> Task :components:browser-errorpages:bundleLibRuntimeToJarRelease
3480:> Task :components:browser-errorpages:processReleaseJavaRes
3481:> Task :components:browser-errorpages:createFullJarRelease
3866:> Task :components:browser-errorpages:bundleLibCompileToJarRelease
3923:> Task :components:browser-errorpages:prepareReleaseArtProfile
4050:> Task :components:browser-errorpages:writeReleaseAarMetadata
4184:> Task :components:browser-errorpages:extractDeepLinksRelease
4185:> Task :components:browser-errorpages:processReleaseManifest
4449:> Task :components:browser-errorpages:mapReleaseSourceSetPaths
4450:> Task :components:browser-errorpages:compileReleaseLibraryResources
4699:warn: removing resource com.cybrsoft.browser:string/lens_camera_image_load_failed without required default value.
4768:warn: removing resource com.cybrsoft.browser:string/lens_camera_image_load_failed without required default value.
4836:warn: removing resource com.cybrsoft.browser:string/lens_camera_image_load_failed without required default value.
4914:> Task :components:browser-errorpages:generateReleaseAssets UP-TO-DATE
4915:> Task :components:browser-errorpages:mergeReleaseAssets
5218:> Task :components:browser-errorpages:extractProguardFiles
5219:> Task :components:browser-errorpages:generateReleaseLintModel
5220:> Task :components:browser-errorpages:prepareLintJarForPublish
5925:> Task :components:browser-errorpages:checkReleaseAarMetadata
5926:> Task :components:browser-errorpages:extractDeepLinksForAarRelease
5927:> Task :components:browser-errorpages:extractReleaseAnnotations
5928:> Task :components:browser-errorpages:mergeReleaseConsumerProguardFiles
5929:> Task :components:browser-errorpages:mergeReleaseJavaResource
5930:> Task :components:browser-errorpages:syncReleaseLibJars
5931:> Task :components:browser-errorpages:bundleReleaseLocalLintAar
6448:> Task :components:browser-errorpages:lintVitalAnalyzeRelease
6449:> Task :components:browser-errorpages:writeReleaseLintModelMetadata
6701:> Task :components:browser-errorpages:generateReleaseLintVitalModel
```

## Last 200 log lines
```
> Task :components:support-utils:lintVitalAnalyzeRelease
> Task :components:support-webextensions:lintVitalAnalyzeRelease
> Task :components:ui-animation:lintVitalAnalyzeRelease
> Task :components:ui-animation:writeReleaseLintModelMetadata
> Task :components:ui-autocomplete:lintVitalAnalyzeRelease
> Task :components:ui-colors:lintVitalAnalyzeRelease
> Task :components:ui-icons:lintVitalAnalyzeRelease
> Task :components:ui-richtext:lintVitalAnalyzeRelease
> Task :components:ui-tabcounter:lintVitalAnalyzeRelease
> Task :components:ui-widgets:lintVitalAnalyzeRelease
> Task :fenix:longfox:lintVitalAnalyzeRelease
> Task :fenix:longfox:writeReleaseLintModelMetadata
> Task :fenix:lintVitalAnalyzeRelease
[mem] 16:05 11101/15701 swap 159
[mem] 16:06 11135/15701 swap 159
> Task :fenix:mergeReleaseComposeMapping
> Task :fenix:compileReleaseArtProfile
> Task :fenix:writeBuildMetadataRelease
> Task :fenix:mergeReleaseAssets
> Task :fenix:compressReleaseAssets
> Task :geckoview:generateReleaseLintVitalModel
> Task :components:browser-domains:generateReleaseLintVitalModel
> Task :components:browser-engine-gecko:generateReleaseLintVitalModel
> Task :components:browser-errorpages:generateReleaseLintVitalModel
> Task :components:browser-icons:generateReleaseLintVitalModel
> Task :components:browser-menu:generateReleaseLintVitalModel
> Task :components:browser-menu2:generateReleaseLintVitalModel
> Task :components:browser-session-storage:generateReleaseLintVitalModel
> Task :components:browser-state:generateReleaseLintVitalModel
> Task :components:browser-storage-sync:generateReleaseLintVitalModel
> Task :components:browser-tabstray:generateReleaseLintVitalModel
> Task :components:browser-thumbnails:generateReleaseLintVitalModel
> Task :components:browser-toolbar:generateReleaseLintVitalModel
> Task :components:compose-awesomebar:generateReleaseLintVitalModel
> Task :components:compose-base:generateReleaseLintVitalModel
> Task :components:compose-browser-toolbar:generateReleaseLintVitalModel
> Task :components:compose-cfr:generateReleaseLintVitalModel
> Task :components:compose-draggable:generateReleaseLintVitalModel
> Task :components:compose-menu:generateReleaseLintVitalModel
> Task :components:concept-accelerometer:generateReleaseLintVitalModel
> Task :components:concept-ai-controls:generateReleaseLintVitalModel
> Task :components:concept-awesomebar:generateReleaseLintVitalModel
> Task :components:concept-base:generateReleaseLintVitalModel
> Task :components:concept-bookmarks-file:generateReleaseLintVitalModel
> Task :components:concept-bookmarks-parser:generateReleaseLintVitalModel
> Task :components:concept-engine:generateReleaseLintVitalModel
> Task :components:concept-fetch:generateReleaseLintVitalModel
> Task :components:concept-integrity:generateReleaseLintVitalModel
> Task :components:concept-llm:generateReleaseLintVitalModel
> Task :components:concept-menu:generateReleaseLintVitalModel
> Task :components:concept-passwords-file:generateReleaseLintVitalModel
> Task :components:concept-passwords-parser:generateReleaseLintVitalModel
> Task :components:concept-push:generateReleaseLintVitalModel
> Task :components:concept-storage:generateReleaseLintVitalModel
> Task :components:concept-storage-bookmarks:generateReleaseLintVitalModel
> Task :components:concept-sync:generateReleaseLintVitalModel
> Task :components:concept-tabstray:generateReleaseLintVitalModel
> Task :components:concept-toolbar:generateReleaseLintVitalModel
> Task :components:feature-accounts:generateReleaseLintVitalModel
> Task :components:feature-accounts-push:generateReleaseLintVitalModel
> Task :components:feature-addons:generateReleaseLintVitalModel
> Task :components:feature-app-links:generateReleaseLintVitalModel
> Task :components:feature-autofill:generateReleaseLintVitalModel
> Task :components:feature-automotive:generateReleaseLintVitalModel
> Task :components:feature-awesomebar:generateReleaseLintVitalModel
> Task :components:feature-contextmenu:generateReleaseLintVitalModel
> Task :components:feature-customtabs:generateReleaseLintVitalModel
> Task :components:feature-downloads:generateReleaseLintVitalModel
> Task :components:feature-findinpage:generateReleaseLintVitalModel
> Task :components:feature-fxsuggest:generateReleaseLintVitalModel
> Task :components:feature-importer:generateReleaseLintVitalModel
> Task :components:feature-intent:generateReleaseLintVitalModel
> Task :components:feature-ipprotection:generateReleaseLintVitalModel
> Task :components:feature-listentopage:generateReleaseLintVitalModel
> Task :components:feature-logins:generateReleaseLintVitalModel
> Task :components:feature-media:generateReleaseLintVitalModel
> Task :components:feature-password-importer:generateReleaseLintVitalModel
> Task :components:feature-privatemode:generateReleaseLintVitalModel
> Task :components:feature-prompts:generateReleaseLintVitalModel
> Task :components:feature-protection-dashboard:generateReleaseLintVitalModel
> Task :components:feature-push:generateReleaseLintVitalModel
> Task :components:feature-pwa:generateReleaseLintVitalModel
> Task :components:feature-qr:generateReleaseLintVitalModel
> Task :components:feature-readerview:generateReleaseLintVitalModel
> Task :components:feature-recentlyclosed:generateReleaseLintVitalModel
> Task :components:feature-search:generateReleaseLintVitalModel
> Task :components:feature-session:generateReleaseLintVitalModel
> Task :components:feature-share:generateReleaseLintVitalModel
> Task :components:feature-sitepermissions:generateReleaseLintVitalModel
> Task :components:feature-summarize:generateReleaseLintVitalModel
> Task :components:feature-syncedtabs:generateReleaseLintVitalModel
> Task :components:feature-tab-collections:generateReleaseLintVitalModel
> Task :components:feature-tabdata-coordinator:generateReleaseLintVitalModel
> Task :components:feature-tabgroups-storage:generateReleaseLintVitalModel
> Task :components:feature-tabs:generateReleaseLintVitalModel
> Task :components:feature-toolbar:generateReleaseLintVitalModel
> Task :components:feature-top-sites:generateReleaseLintVitalModel
> Task :components:feature-webauthn:generateReleaseLintVitalModel
> Task :components:feature-webcompat:generateReleaseLintVitalModel
> Task :components:feature-webcompat-reporter:generateReleaseLintVitalModel
> Task :components:feature-webnotifications:generateReleaseLintVitalModel
> Task :components:lib-accelerometer-sensormanager:generateReleaseLintVitalModel
> Task :components:lib-ai-controls:generateReleaseLintVitalModel
> Task :components:lib-bookmark-parser-jsoup:generateReleaseLintVitalModel
> Task :components:lib-bookmarks-file:generateReleaseLintVitalModel
> Task :components:lib-crash:generateReleaseLintVitalModel
> Task :components:lib-crash-sentry:generateReleaseLintVitalModel
> Task :components:lib-dataprotect:generateReleaseLintVitalModel
> Task :components:lib-installation-blockstore:generateReleaseLintVitalModel
> Task :components:lib-integrity-googleplay:generateReleaseLintVitalModel
> Task :components:lib-llm-mlpa:generateReleaseLintVitalModel
> Task :components:lib-password-parser-csv:generateReleaseLintVitalModel
> Task :components:lib-passwords-file:generateReleaseLintVitalModel
> Task :components:lib-publicsuffixlist:generateReleaseLintVitalModel
> Task :components:lib-push-firebase:generateReleaseLintVitalModel
> Task :components:lib-shake:generateReleaseLintVitalModel
> Task :components:lib-state:generateReleaseLintVitalModel
> Task :components:service-digitalassetlinks:generateReleaseLintVitalModel
> Task :components:service-firefox-accounts:generateReleaseLintVitalModel
> Task :components:service-firefox-relay:generateReleaseLintVitalModel
> Task :components:service-glean:generateReleaseLintVitalModel
> Task :components:service-location:generateReleaseLintVitalModel
> Task :components:service-mars:generateReleaseLintVitalModel
> Task :components:service-merino-manifest:generateReleaseLintVitalModel
> Task :components:service-nimbus:generateReleaseLintVitalModel
> Task :components:service-pocket:generateReleaseLintVitalModel
> Task :components:service-sync-autofill:generateReleaseLintVitalModel
> Task :components:service-sync-logins:generateReleaseLintVitalModel
> Task :components:support-appservices:generateReleaseLintVitalModel
> Task :components:support-base:generateReleaseLintVitalModel
> Task :components:support-images:generateReleaseLintVitalModel
> Task :components:support-ktx:generateReleaseLintVitalModel
> Task :components:support-license:generateReleaseLintVitalModel
> Task :components:support-locale:generateReleaseLintVitalModel
> Task :components:support-remotesettings:generateReleaseLintVitalModel
> Task :components:support-utils:generateReleaseLintVitalModel
> Task :components:support-webextensions:generateReleaseLintVitalModel
> Task :components:ui-animation:generateReleaseLintVitalModel
> Task :components:ui-autocomplete:generateReleaseLintVitalModel
> Task :components:ui-colors:generateReleaseLintVitalModel
> Task :components:ui-icons:generateReleaseLintVitalModel
> Task :components:ui-richtext:generateReleaseLintVitalModel
> Task :components:ui-tabcounter:generateReleaseLintVitalModel
> Task :components:ui-widgets:generateReleaseLintVitalModel
> Task :fenix:longfox:generateReleaseLintVitalModel

> Task :fenix:lintVitalReportRelease
Lint found no errors or warnings

28 errors/warnings were listed in the baseline file (/home/runner/firefox-android/mobile/android/fenix/app/lint-baseline.xml) but not found in the project; perhaps they have been fixed?

Note: The baseline was created using a different target/variant than it was checked against.
Creation variant: lint
Current variant: lintVitalRelease

> Task :fenix:lintVitalRelease
> Task :fenix:collectReleaseDependencies
> Task :fenix:sdkReleaseDependencyData
> Task :fenix:writeReleaseAppMetadata
> Task :fenix:writeReleaseSigningConfigVersions
> Task :fenix:convertShrunkResourcesToBinaryRelease
> Task :fenix:optimizeReleaseResources
> Task :fenix:packageRelease
> Task :fenix:assembleRelease
> Task :fenix:createReleaseApkListingFileRedirect

[Incubating] Problems report is available at: file:///home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/reports/problems/problems-report.html

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.8.1/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD SUCCESSFUL in 12m 34s
4567 actionable tasks: 4542 executed, 25 up-to-date
Configuration cache entry stored.
/dev/mapper/cow-root  145G   70G   76G  48% /

=== STAGE: find APK
    16:07:14 UTC
    /home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/mobile/android/fenix/app/outputs/apk/release/fenix-arm64-v8a-release-unsigned.apk
    /home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/mobile/android/fenix/app/outputs/apk/release/fenix-armeabi-v7a-release-unsigned.apk
    /home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/mobile/android/fenix/app/outputs/apk/release/fenix-x86_64-release-unsigned.apk

=== STAGE: sign APK
    16:07:16 UTC
    build-tools: /home/runner/.mozbuild/android-sdk-linux/build-tools/37.0.0
    keytool: /usr/bin/keytool
Generating 4,096 bit RSA key pair and self-signed certificate (SHA384withRSA) with a validity of 10,000 days
	for: CN=Cybrsoft Browser (temporary test key)
    signing with a TEMPORARY key (no ANDROID_KEYSTORE secrets yet)
V3.0 Signer: certificate DN: CN=Cybrsoft Browser (temporary test key)
V3.0 Signer: certificate SHA-256 digest: 26586883dadae16e2250741c29ad77b078be24040244c42bc49e71686218220c
V3.0 Signer: certificate SHA-1 digest: f1c9f5bf605f3b2d5b24b29756c65e571335328b
V3.0 Signer: certificate MD5 digest: a7e1c36ce00970a28e53cfc8effa466f
c6f1a98202dc14b12fd947c0dc0a66f102d986533d99c31f369eb475f5106093  Cybrsoft-Browser-Android-0.1.0-arm64.apk

=== STAGE: done
    16:07:22 UTC
```
