# build-android status
- state: finished (build success)
- run: https://github.com/Cybrsoft/cybrsoft-browser/actions/runs/49360607903 (attempt 1)
- commit: ae25a2ffe888c52c2457bac7bd9b19ccfa8617d5
- written: 2026-12-14T18:56:16Z
- build: success
- publish: skipped 
- last stage: done

## Machine
```
               total        used        free      shared  buff/cache   available
Mem:           15983       11100         714          37        4553        4883
Swap:          15359         107       15252
Filesystem      Size  Used Avail Use% Mounted on
/dev/root       145G   73G   72G  51% /
/dev/root       145G   73G   72G  51% /
-- biggest processes (RSS MB)
  10028  java
    109  provjobd4159265
     91  Runner.Worker
     57  Runner.Listener
     51  dockerd
     46  php-fpm8.3
-- memory samples (time used/total MB, swap used MB)
[mem] 18:31 972/15983 swap 0
[mem] 18:32 1321/15983 swap 0
[mem] 18:33 1705/15983 swap 0
[mem] 18:34 1146/15983 swap 0
[mem] 18:35 1487/15983 swap 0
[mem] 18:36 4317/15983 swap 0
[mem] 18:37 5777/15983 swap 0
[mem] 18:38 6407/15983 swap 0
[mem] 18:39 7790/15983 swap 0
[mem] 18:40 8686/15983 swap 0
[mem] 18:41 4938/15983 swap 0
[mem] 18:42 5103/15983 swap 0
[mem] 18:43 5448/15983 swap 0
[mem] 18:44 6145/15983 swap 0
[mem] 18:45 6551/15983 swap 0
[mem] 18:46 7663/15983 swap 191
[mem] 18:47 9535/15983 swap 188
[mem] 18:48 10788/15983 swap 187
[mem] 18:49 11497/15983 swap 186
[mem] 18:50 11473/15983 swap 185
[mem] 18:51 10782/15983 swap 185
[mem] 18:52 10810/15983 swap 185
[mem] 18:53 10836/15983 swap 185
[mem] 18:54 10980/15983 swap 184
[mem] 18:55 10947/15983 swap 184
```

## Errors (grep)
```
767: 0:30.08 Installing terser for mach using "/home/runner/.mozbuild/node/bin/node /home/runner/.mozbuild/node/bin/npm ci --loglevel=error"...
1247: 5:42.78 W Notification center failed: Install notify-send (usually part of the libnotify package) to get a notification when the build finishes.
1384:> Task :components:browser-errorpages:preBuild UP-TO-DATE
1385:> Task :components:browser-errorpages:preReleaseBuild UP-TO-DATE
1386:> Task :components:browser-errorpages:mergeReleaseJniLibFolders
1387:> Task :components:browser-errorpages:mergeReleaseNativeLibs NO-SOURCE
1388:> Task :components:browser-errorpages:copyReleaseJniLibsProjectOnly
3043:> Task :components:browser-errorpages:generateReleaseResources
3044:> Task :components:browser-errorpages:packageReleaseResources
3045:> Task :components:browser-errorpages:processReleaseNavigationResources
3046:> Task :components:browser-errorpages:parseReleaseLocalResources
3047:> Task :components:browser-errorpages:generateReleaseRFile
3048:> Task :components:browser-errorpages:compileReleaseKotlin
3049:> Task :components:browser-errorpages:javaPreCompileRelease
3050:> Task :components:browser-errorpages:compileReleaseJavaWithJavac NO-SOURCE
3051:> Task :components:browser-errorpages:mergeReleaseGeneratedProguardFiles
3052:> Task :components:browser-errorpages:exportReleaseConsumerProguardFiles
3488:> Task :components:browser-errorpages:bundleLibRuntimeToJarRelease
3489:> Task :components:browser-errorpages:processReleaseJavaRes
3490:> Task :components:browser-errorpages:createFullJarRelease
3875:> Task :components:browser-errorpages:bundleLibCompileToJarRelease
3932:> Task :components:browser-errorpages:prepareReleaseArtProfile
4059:> Task :components:browser-errorpages:writeReleaseAarMetadata
4193:> Task :components:browser-errorpages:extractDeepLinksRelease
4194:> Task :components:browser-errorpages:processReleaseManifest
4459:> Task :components:browser-errorpages:mapReleaseSourceSetPaths
4460:> Task :components:browser-errorpages:compileReleaseLibraryResources
4709:warn: removing resource com.cybrsoft.browser:string/lens_camera_image_load_failed without required default value.
4778:warn: removing resource com.cybrsoft.browser:string/lens_camera_image_load_failed without required default value.
4846:warn: removing resource com.cybrsoft.browser:string/lens_camera_image_load_failed without required default value.
4924:> Task :components:browser-errorpages:generateReleaseAssets UP-TO-DATE
4925:> Task :components:browser-errorpages:mergeReleaseAssets
5228:> Task :components:browser-errorpages:extractProguardFiles
5229:> Task :components:browser-errorpages:generateReleaseLintModel
5230:> Task :components:browser-errorpages:prepareLintJarForPublish
5935:> Task :components:browser-errorpages:checkReleaseAarMetadata
5936:> Task :components:browser-errorpages:extractDeepLinksForAarRelease
5937:> Task :components:browser-errorpages:extractReleaseAnnotations
5938:> Task :components:browser-errorpages:mergeReleaseConsumerProguardFiles
5939:> Task :components:browser-errorpages:mergeReleaseJavaResource
5940:> Task :components:browser-errorpages:syncReleaseLibJars
5941:> Task :components:browser-errorpages:bundleReleaseLocalLintAar
6458:> Task :components:browser-errorpages:lintVitalAnalyzeRelease
6459:> Task :components:browser-errorpages:writeReleaseLintModelMetadata
6707:> Task :components:browser-errorpages:generateReleaseLintVitalModel
```

## Last 200 log lines
```
> Task :components:ui-icons:lintVitalAnalyzeRelease
> Task :components:ui-richtext:lintVitalAnalyzeRelease
> Task :components:ui-tabcounter:lintVitalAnalyzeRelease
> Task :components:ui-widgets:lintVitalAnalyzeRelease
> Task :fenix:longfox:lintVitalAnalyzeRelease
> Task :fenix:longfox:writeReleaseLintModelMetadata
[mem] 18:53 10836/15983 swap 185
> Task :fenix:lintVitalAnalyzeRelease
[mem] 18:54 10980/15983 swap 184
[mem] 18:55 10947/15983 swap 184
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
> Task :fenix:mergeReleaseComposeMapping
> Task :fenix:convertShrunkResourcesToBinaryRelease
> Task :fenix:writeBuildMetadataRelease
> Task :fenix:mergeReleaseAssets
> Task :fenix:compileReleaseArtProfile
> Task :fenix:compressReleaseAssets
> Task :fenix:optimizeReleaseResources
> Task :fenix:packageRelease
> Task :fenix:assembleRelease
> Task :fenix:createReleaseApkListingFileRedirect

[Incubating] Problems report is available at: file:///home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/reports/problems/problems-report.html

Deprecated Gradle features were used in this build, making it incompatible with Gradle 10.

You can use '--warning-mode all' to show the individual deprecation warnings and determine if they come from your own scripts or plugins.

For more on this, please refer to https://docs.gradle.org/9.8.1/userguide/command_line_interface.html#sec:command_line_warnings in the Gradle documentation.

BUILD SUCCESSFUL in 15m 39s
4567 actionable tasks: 4542 executed, 25 up-to-date
Configuration cache entry stored.
/dev/root       145G   73G   72G  51% /

=== STAGE: find APK
    18:55:58 UTC
    /home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/mobile/android/fenix/app/outputs/apk/release/fenix-arm64-v8a-release-unsigned.apk
    /home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/mobile/android/fenix/app/outputs/apk/release/fenix-armeabi-v7a-release-unsigned.apk
    /home/runner/firefox-android/objdir-cybrsoft-android/gradle/build/mobile/android/fenix/app/outputs/apk/release/fenix-x86_64-release-unsigned.apk

=== STAGE: check uBlock Origin is in the APK
    18:56:00 UTC
    want 5ffd52b863d5a02a639423e90252f7a7f8866c5599e360970f4d1f69dfc4b74a
    got  5ffd52b863d5a02a639423e90252f7a7f8866c5599e360970f4d1f69dfc4b74a

=== STAGE: sign APK
    18:56:00 UTC
    build-tools: /home/runner/.mozbuild/android-sdk-linux/build-tools/37.0.0
    keytool: /usr/bin/keytool
Generating 4,096 bit RSA key pair and self-signed certificate (SHA384withRSA) with a validity of 10,000 days
	for: CN=Cybrsoft Browser (temporary test key)
    signing with a TEMPORARY key (no ANDROID_KEYSTORE secrets yet)
V3.0 Signer: certificate DN: CN=Cybrsoft Browser (temporary test key)
V3.0 Signer: certificate SHA-256 digest: 26c6df7d23845fcdef99bb3bba4e19ebecc683acadd825801d7aed32dc663589
V3.0 Signer: certificate SHA-1 digest: 43ee47da9d5bcd10c31d369ac191a11455191f0b
V3.0 Signer: certificate MD5 digest: 5592ee256cb5ba2cf2ff405fdd14f508
5ac662325aaa32d277b349bcc7f585aff1b0fe3a9e402ace7ddf8e2e321f7d63  Cybrsoft-Browser-Android-0.2.0-arm64.apk

=== STAGE: done
    18:56:06 UTC
```
