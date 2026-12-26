package com.virifixo.mobile.safetytest;

import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "IncomingShare")
public class IncomingSharePlugin extends Plugin {
    private static final long MAX_SHARED_BYTES = 256L * 1024L * 1024L;
    private static final Object LOCK = new Object();
    private static JSObject pendingShare;
    private final ExecutorService copyExecutor = Executors.newSingleThreadExecutor();

    @Override
    public void load() {
        super.load();
        Intent launchIntent = getActivity().getIntent();
        if (launchIntent != null) {
            acceptIntent(launchIntent, true);
        }
    }

    @Override
    public void handleOnNewIntent(Intent intent) {
        acceptIntent(intent, true);
    }

    @PluginMethod
    public void getPendingShare(PluginCall call) {
        synchronized (LOCK) {
            if (pendingShare == null) {
                JSObject empty = new JSObject();
                empty.put("available", false);
                call.resolve(empty);
            } else {
                JSObject result = pendingShare;
                pendingShare = null;
                call.resolve(result);
            }
        }
    }

    @PluginMethod
    public void deleteSharedFile(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.trim().isEmpty()) {
            call.reject("Missing shared-file path.");
            return;
        }
        try {
            File root = new File(getContext().getCacheDir(), "virifixo-shared").getCanonicalFile();
            File target = new File(path).getCanonicalFile();
            if (!target.getPath().startsWith(root.getPath() + File.separator)) {
                call.reject("The requested file is outside the VIRIFIXO share cache.");
                return;
            }
            if (target.exists() && !target.delete()) {
                call.reject("The temporary shared file could not be deleted.");
                return;
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to clean up the temporary shared file.", error);
        }
    }

    private void acceptIntent(Intent intent, boolean notifyWhenReady) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        String mimeType = intent.getType();
        if (mimeType == null || !mimeType.toLowerCase().startsWith("video/")) return;
        Uri candidateUri;
        try {
            candidateUri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        } catch (RuntimeException error) {
            publishError("Android could not read the shared video reference.", notifyWhenReady);
            return;
        }
        if (candidateUri == null) {
            ClipData clipData = intent.getClipData();
            if (clipData != null && clipData.getItemCount() > 0) candidateUri = clipData.getItemAt(0).getUri();
        }
        if (candidateUri == null) {
            publishError("The sending app did not provide a video file.", notifyWhenReady);
            return;
        }
        final Uri sharedUri = candidateUri;
        copyExecutor.execute(() -> copySharedVideo(sharedUri, mimeType, notifyWhenReady));
    }

    private void copySharedVideo(Uri source, String mimeType, boolean notifyWhenReady) {
        File destination = null;
        try {
            String displayName = readDisplayName(source);
            String extension = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType);
            if (extension == null || extension.isEmpty()) extension = "video";
            File directory = new File(getContext().getCacheDir(), "virifixo-shared");
            if (!directory.exists() && !directory.mkdirs()) {
                throw new IllegalStateException("Temporary storage could not be created.");
            }
            String safeName = UUID.randomUUID().toString() + "." + extension.replaceAll("[^A-Za-z0-9]", "");
            destination = new File(directory, safeName);
            long total = 0;
            try (InputStream input = getContext().getContentResolver().openInputStream(source);
                 FileOutputStream output = new FileOutputStream(destination)) {
                if (input == null) throw new IllegalStateException("The shared video could not be opened.");
                byte[] buffer = new byte[64 * 1024];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    total += count;
                    if (total > MAX_SHARED_BYTES) {
                        throw new IllegalStateException("This shared video is larger than the 256 MB import limit.");
                    }
                    output.write(buffer, 0, count);
                }
            }
            JSObject result = new JSObject();
            result.put("available", true);
            result.put("path", destination.getAbsolutePath());
            result.put("name", displayName == null || displayName.isEmpty() ? "shared-video." + extension : displayName);
            result.put("mimeType", mimeType);
            result.put("size", total);
            publish(result, notifyWhenReady);
        } catch (Exception error) {
            if (destination != null && destination.exists()) destination.delete();
            publishError(error.getMessage() == null ? "The shared video could not be imported." : error.getMessage(), notifyWhenReady);
        }
    }

    private String readDisplayName(Uri uri) {
        try (Cursor cursor = getContext().getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (index >= 0) return cursor.getString(index);
            }
        } catch (Exception ignored) {
            // A display name is optional; the copied file remains usable.
        }
        return null;
    }

    private void publishError(String message, boolean notifyWhenReady) {
        JSObject result = new JSObject();
        result.put("available", true);
        result.put("error", message);
        publish(result, notifyWhenReady);
    }

    private void publish(JSObject result, boolean notifyWhenReady) {
        synchronized (LOCK) {
            pendingShare = result;
        }
        if (notifyWhenReady) {
            getActivity().runOnUiThread(() -> notifyListeners("incomingShare", result));
        }
    }
}
