import React, { useEffect, useRef, useState } from "react";
import { View, Button, Alert, Image, ActivityIndicator } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import * as FileSystem from "expo-file-system/legacy";
import { decode as atob } from "base-64";
import { supabase } from "./supabase";

export default function PhotoCapture({
  inspectionId,
  onDone,
}: { inspectionId: string; onDone?: () => void }) {
  const camRef = useRef<CameraView | null>(null);
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // Camera permission
        if (!camPerm?.granted) {
          const res = await requestCamPerm();
          if (!res.granted) {
            Alert.alert("Camera permission denied");
            return;
          }
        }
        // Location permission
        const { status: loc } = await Location.requestForegroundPermissionsAsync();
        if (loc !== "granted") {
          Alert.alert("Location permission denied");
          return;
        }
        setReady(true);
      } catch (e: any) {
        Alert.alert("Init error", e?.message ?? String(e));
      }
    })();
  }, [camPerm?.granted]);

  function base64ToUint8Array(b64: string) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function takePhoto() {
    try {
      // Take picture
      const snap = await camRef.current?.takePictureAsync();
      if (!snap?.uri) throw new Error("No photo URI returned");
      setPhotoUri(snap.uri);

      // GPS
      const { coords } = await Location.getCurrentPositionAsync({});

      // Prepare upload
      const fileName = `${inspectionId}-${Date.now()}.jpg`;
      const storagePath = `inspections/${fileName}`;

      // Read file as base64, convert to Uint8Array
      const b64 = await FileSystem.readAsStringAsync(snap.uri, {
        encoding: "base64",
      });
      const bytes = base64ToUint8Array(b64);

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("inspection-photos")
        .upload(storagePath, bytes, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (uploadError) {
        Alert.alert("Upload failed", uploadError.message);
        return;
      }

      // Insert photo metadata
      const { error: dbError } = await supabase.from("photos").insert({
        inspection_id: inspectionId,
        storage_path: storagePath,
        kind: "unit",
        geo_lat: coords.latitude,
        geo_lng: coords.longitude,
      });
      if (dbError) {
        Alert.alert("DB insert failed", dbError.message);
        return;
      }

      Alert.alert("✅ Photo saved with GPS + audit trail");
      onDone?.();
    } catch (e: any) {
      Alert.alert("Capture error", e?.message ?? String(e));
    }
  }

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {!photoUri && (
        <CameraView ref={camRef} style={{ flex: 1 }} facing="back" mode="picture" />
      )}
      {photoUri && (
        <Image source={{ uri: photoUri }} style={{ flex: 1 }} resizeMode="contain" />
      )}
      <Button title="Take Photo" onPress={takePhoto} />
      {onDone && <Button title="Back to List" onPress={onDone} />}
    </View>
  );
}
