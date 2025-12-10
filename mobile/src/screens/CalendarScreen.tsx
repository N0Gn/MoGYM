import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import { getCalendar } from "../api/api";

type CalendarEntry = {
  id: string;
  date: string;
  status: "planned" | "done" | "missed";
  notes: string | null;
  workout_name: string | null;
};

export default function CalendarScreen() {
  const { token } = useAuth();
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;

  useEffect(() => {
    async function load() {
      if (!token) return;
      try {
        const data = await getCalendar(token, year, month);
        setEntries(data);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token, year, month]);

  if (!token) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Faça login para ver o calendário.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Carregando calendário...</Text>
      </View>
    );
  }

  function formatStatus(status: CalendarEntry["status"]) {
    if (status === "planned") return "Planejado";
    if (status === "done") return "Concluído";
    return "Faltou";
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.date}>{item.date}</Text>
            <Text style={styles.workout}>
              {item.workout_name || "Sem ficha atribuída"}
            </Text>
            <Text style={styles.status}>{formatStatus(item.status)}</Text>
            {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.text}>
            Nenhum treino marcado para este mês.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  center: {
    flex: 1,
    backgroundColor: "#020617",
    alignItems: "center",
    justifyContent: "center",
  },
  text: { color: "#e5e7eb", textAlign: "center" },
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  date: { color: "#e5e7eb", fontWeight: "600" },
  workout: { color: "#cbd5f5", marginTop: 2 },
  status: { color: "#a5b4fc", marginTop: 4, fontSize: 12 },
  notes: { color: "#9ca3af", marginTop: 4, fontSize: 12 },
});
