import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Link } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';
import { USER_ROLE, ACCESSIBILITY_NEEDS } from '../../constants/Config';
import type { UserRole, AccessibilityNeed } from '../../types';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(USER_ROLE.PASSENGER);
  const [selectedNeeds, setSelectedNeeds] = useState<AccessibilityNeed[]>([]);

  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const toggleNeed = (need: AccessibilityNeed) => {
    setSelectedNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need]
    );
  };

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please fill in all required fields.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Password must be at least 8 characters.');
      return;
    }
    clearError();
    await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      role,
      accessibilityNeeds: role === USER_ROLE.PASSENGER ? selectedNeeds : [],
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>P</Text>
          </View>
          <Text style={styles.appName}>Paired</Text>
          <Text style={styles.tagline}>Create your account</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Role selector */}
          <Text style={styles.label}>I am a…</Text>
          <View style={styles.roleRow}>
            {([USER_ROLE.PASSENGER, USER_ROLE.DRIVER] as UserRole[]).map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.roleButton, role === r && styles.roleButtonActive]}
                onPress={() => setRole(r)}
                accessibilityRole="radio"
                accessibilityState={{ checked: role === r }}
              >
                <Text style={[styles.roleText, role === r && styles.roleTextActive]}>
                  {r === USER_ROLE.PASSENGER ? '🧑 Passenger' : '🚌 Driver'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field label="Full Name" value={name} onChangeText={setName} placeholder="Jane Doe" />
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
          />
          <Field
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            placeholder="+20 100 000 0000"
            keyboardType="phone-pad"
          />
          <Field
            label="Password (min. 8 chars)"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />

          {/* Accessibility needs (passenger only) */}
          {role === USER_ROLE.PASSENGER && (
            <View style={styles.needsSection}>
              <Text style={styles.label}>Accessibility needs (optional)</Text>
              <View style={styles.needsGrid}>
                {ACCESSIBILITY_NEEDS.map((need) => (
                  <TouchableOpacity
                    key={need}
                    style={[
                      styles.needChip,
                      selectedNeeds.includes(need) && styles.needChipActive,
                    ]}
                    onPress={() => toggleNeed(need)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selectedNeeds.includes(need) }}
                  >
                    <Text
                      style={[
                        styles.needText,
                        selectedNeeds.includes(need) && styles.needTextActive,
                      ]}
                    >
                      {need}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel="Create account"
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.link}>Sign In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Reusable field component ─────────────────────────────────────────────────

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  secureTextEntry?: boolean;
}

function Field({ label, value, onChangeText, placeholder, keyboardType = 'default', secureTextEntry }: FieldProps) {
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.text.disabled}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
        returnKeyType="next"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.primary },
  container: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  header: { alignItems: 'center', marginBottom: SPACING.xl },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  logoText: { fontSize: 36, fontWeight: FONT_WEIGHT.bold, color: Colors.white },
  appName: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: Colors.white },
  tagline: { fontSize: FONT_SIZE.sm, color: 'rgba(255,255,255,0.7)', marginTop: SPACING.xs },
  form: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    ...SHADOW.lg,
  },
  errorBanner: {
    backgroundColor: '#FDECEC',
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.error,
  },
  errorText: { color: Colors.error, fontSize: FONT_SIZE.sm },
  label: {
    fontSize: FONT_SIZE.sm,
    fontWeight: FONT_WEIGHT.semibold,
    color: Colors.text.primary,
    marginBottom: SPACING.xs,
  },
  roleRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  roleButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  roleButtonActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight + '15' },
  roleText: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, fontWeight: FONT_WEIGHT.medium },
  roleTextActive: { color: Colors.primary, fontWeight: FONT_WEIGHT.bold },
  inputWrapper: { marginBottom: SPACING.md },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZE.md,
    color: Colors.text.primary,
    backgroundColor: Colors.background,
  },
  needsSection: { marginBottom: SPACING.md },
  needsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  needChip: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  needChipActive: { borderColor: Colors.accent, backgroundColor: Colors.accent + '20' },
  needText: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary },
  needTextActive: { color: Colors.accentDark, fontWeight: FONT_WEIGHT.semibold },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: Colors.white, fontWeight: FONT_WEIGHT.bold, fontSize: FONT_SIZE.md },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.lg },
  footerText: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary },
  link: { fontSize: FONT_SIZE.sm, color: Colors.primary, fontWeight: FONT_WEIGHT.semibold },
});
