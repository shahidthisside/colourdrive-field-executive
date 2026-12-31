# Retrofit + Gson models are reflected over, so keep their names and fields.
-keep class com.colourdrive.fieldexec.data.model.** { *; }
-keepattributes Signature
-keepattributes *Annotation*
-dontwarn okhttp3.**
-dontwarn retrofit2.**
