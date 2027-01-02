-keep class com.aichinesetutor.app.** { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
}
-keepattributes SourceFile,LineNumberTable
