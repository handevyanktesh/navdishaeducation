import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/theme";

export default function IndexGateScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Navdisha Education</Text>
      <ActivityIndicator size="large" color={colors.white} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  title: {
    color: colors.white,
    fontSize: 24,
    fontWeight: "800",
  },
  spinner: {
    marginTop: spacing.lg,
  },
});
