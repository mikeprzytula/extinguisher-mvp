import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { supabase } from "./src/supabase";
import PhotoCapture from "./src/PhotoCapture";

type Extinguisher = {
  id: string;
  serial: string | null;
  type: string | null;
  rating: string | null;
  last_hard_inspection_date: string | null;
  last_soft_inspected_at: string | null;
};

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // For list view
  const [items, setItems] = useState<Extinguisher[]>([]);
  const [loading, setLoading] = useState(false);

  // After creating an inspection, we show the camera
  const [activeInspectionId, setActiveInspectionId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signIn() {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      Alert.alert("Login error", error.message);
      return;
    }
    setSession(data.session);
  }

  async function loadExtinguishers() {
    setLoading(true);
    const { data, error } = await supabase
      .from("extinguishers")
      .select(
        "id, serial, type, rating, last_hard_inspection_date, last_soft_inspected_at"
      )
      .order("created_at", { ascending: true });
    setLoading(false);
    if (error) {
      Alert.alert("Load error", error.message);
      return;
    }
    setItems((data ?? []) as Extinguisher[]);
  }

  useEffect(() => {
    if (session) loadExtinguishers();
  }, [session]);

  async function addTestInspection(extinguisherId: string) {
    const { data: ins, error } = await supabase
      .from("inspections")
      .insert({
        extinguisher_id: extinguisherId,
        pass: true,
        notes: "MVP mobile test",
        checklist: {
          gauge_in_green: true,
          pin_seal_intact: true,
          hose_ok: true,
          mounting_accessible: true,
          signage_present: true,
        },
        capture_method: "manual",
      })
      .select()
      .single();

    if (error) {
      Alert.alert("Insert failed", error.message);
      return;
    }

    // Show the PhotoCapture screen for this new inspection
    setActiveInspectionId(ins.id);
  }

  // If user is not logged in, show login
  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.h1}>Extinguisher MVP</Text>
        <Text style={styles.p}>Sign in with a Supabase test user.</Text>
        <TextInput
          style={styles.input}
          placeholder="email"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Button title="Sign in" onPress={signIn} />
      </SafeAreaView>
    );
  }

  // After creating an inspection, capture a photo
  if (activeInspectionId) {
    return (
      <PhotoCapture
        inspectionId={activeInspectionId}
        onDone={() => {
          setActiveInspectionId(null);
          loadExtinguishers(); // refresh list to reflect soft date or new photo count later
        }}
      />
    );
  }

  // List extinguishers
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.h2}>Extinguishers</Text>
      {loading ? (
        <ActivityIndicator />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.serial}>{item.serial ?? "(no serial)"}</Text>
              <Text style={styles.p}>Type: {item.type ?? "-"}</Text>
              <Text style={styles.p}>Rating: {item.rating ?? "-"}</Text>
              <Text style={styles.p}>Hard date: {item.last_hard_inspection_date ?? "-"}</Text>
              <Text style={styles.p}>Soft date: {item.last_soft_inspected_at ?? "-"}</Text>
              <Button
                title="Add test inspection"
                onPress={() => addTestInspection(item.id)}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  h1: { fontSize: 24, fontWeight: "700", marginBottom: 12 },
  h2: { fontSize: 20, fontWeight: "700", marginBottom: 8 },
  p: { fontSize: 14, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  card: { borderWidth: 1, borderColor: "#eee", borderRadius: 12, padding: 12 },
  serial: { fontSize: 16, fontWeight: "600", marginBottom: 6 },
});
