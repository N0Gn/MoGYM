import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

import { login } from '../../api/auth';
import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { IconSymbol } from '../../components/ui/icon-symbol';
import { Fonts } from '../../constants/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  // ✅ LOGIN
  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Atenção', 'Preencha e-mail e senha.');
      return;
    }

    try {
      setLoading(true);
      await login(email.trim(), password);
      Alert.alert('Sucesso', 'Login realizado com sucesso!');
    } catch (err) {
      console.error(err);
      Alert.alert(
        'Erro',
        'Não foi possível fazer login.\nVerifique e-mail/senha e se o backend está rodando.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleRegister() {
    router.push('/register');
  }

  return (
    <ThemedView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* TOPO */}
        <View style={styles.header}>
          <IconSymbol
            size={72}
            color="#22c55e"
            name="figure.strengthtraining.functional"
          />
          <ThemedText
            type="title"
            style={[styles.title, { fontFamily: Fonts?.rounded ?? undefined }]}
          >
            MoGYM
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Organize seus treinos, calendário e dieta em um só lugar.
          </ThemedText>
        </View>

        {/* CARD DE LOGIN */}
        <View style={styles.card}>
          <ThemedText style={styles.cardTitle}>Faça seu login</ThemedText>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="E-mail"
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={styles.input}
              placeholder="Senha"
              placeholderTextColor="#9ca3af"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary]}
              onPress={handleLogin}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText}>
                {loading ? 'Entrando...' : 'Entrar'}
              </ThemedText>
            </TouchableOpacity>

            {/* ✅ AGORA NAVEGA PARA /register */}
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={handleRegister}
            >
              <ThemedText style={styles.buttonSecondaryText}>
                Criar conta
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* RODAPÉ */}
        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>
            © {new Date().getFullYear()} MoGYM
          </ThemedText>
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    alignItems: 'center',
    paddingTop: 64,
    paddingHorizontal: 24,
    gap: 8,
  },
  title: {
    fontSize: 32,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: '#e5e7eb',
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    color: '#9ca3af',
  },
  card: {
    marginTop: 32,
    marginHorizontal: 24,
    backgroundColor: '#0b1120',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 8,
    gap: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e5e7eb',
    marginBottom: 4,
  },
  form: {
    gap: 12,
  },
  input: {
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#e5e7eb',
    fontSize: 14,
  },
  button: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonPrimary: {
    backgroundColor: '#22c55e',
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: '#4b5563',
    backgroundColor: '#020617',
  },
  buttonText: {
    color: '#020617',
    fontWeight: '600',
    fontSize: 15,
  },
  buttonSecondaryText: {
    color: '#e5e7eb',
    fontWeight: '500',
    fontSize: 15,
  },
  footer: {
    marginTop: 'auto',
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#6b7280',
  },
});
