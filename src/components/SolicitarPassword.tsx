import React, { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, Modal, ActivityIndicator
} from 'react-native';
import { Colors } from '../constants/colors';
import { derivarClave } from '../services/encryption.service';
import { useAuth } from '../context/AuthContext';

type Props = {
    visible: boolean;
    onExito: (clave: string) => void;
    onCancelar: () => void;
};

export default function SolicitarPassword({ visible, onExito, onCancelar }: Props) {
    const { user, signIn, setClaveMaestra } = useAuth();
    const [password, setPassword] = useState('');
    const [mostrar, setMostrar] = useState(false);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');

    const handleConfirmar = async () => {
        setError('');
        if (!password.trim()) {
            setError('Ingresa tu contraseña');
            return;
        }

        setCargando(true);
        try {
            const { data, error: authError } = await import('../lib/supabase')
                .then(m => m.supabase.auth.signInWithPassword({
                    email: user?.email ?? '',
                    password: password.trim(),
                }));

            if (authError) {
                setError('Contraseña incorrecta');
                setCargando(false);
                return;
            }

            const clave = derivarClave(password.trim(), user!.id);
            setClaveMaestra(clave);
            setPassword('');
            onExito(clave);
        } catch {
            setError('Error al verificar la contraseña');
        } finally {
            setCargando(false);
        }
    };

    return (
        <Modal visible={visible} animationType="fade" transparent>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <Text style={styles.icono}>🔐</Text>
                    <Text style={styles.titulo}>Confirma tu identidad</Text>
                    <Text style={styles.descripcion}>
                        Ingresa tu contraseña de Vaultify para continuar
                    </Text>

                    {error ? (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorTexto}>⚠️ {error}</Text>
                        </View>
                    ) : null}

                    <View style={styles.inputRow}>
                        <TextInput
                            style={[styles.input, { flex: 1, marginBottom: 0 }]}
                            placeholder="Tu contraseña"
                            placeholderTextColor={Colors.textSecondary}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!mostrar}
                            autoFocus
                        />
                        <TouchableOpacity
                            style={styles.eyeBtn}
                            onPress={() => setMostrar(!mostrar)}
                        >
                            <Text>{mostrar ? '🙈' : '👁️'}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.botones}>
                        <TouchableOpacity style={styles.btnCancelar} onPress={() => {
                            setPassword('');
                            setError('');
                            onCancelar();
                        }}>
                            <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.btnConfirmar, cargando && styles.btnDisabled]}
                            onPress={handleConfirmar}
                            disabled={cargando}
                        >
                            {cargando
                                ? <ActivityIndicator color={Colors.text} size="small" />
                                : <Text style={styles.btnConfirmarTexto}>Confirmar</Text>
                            }
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center', alignItems: 'center', padding: 24,
    },
    card: {
        backgroundColor: Colors.surface, borderRadius: 20,
        padding: 24, width: '100%', borderWidth: 1,
        borderColor: Colors.border, alignItems: 'center',
    },
    icono: { fontSize: 40, marginBottom: 12 },
    titulo: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 8 },
    descripcion: {
        fontSize: 13, color: Colors.textSecondary,
        textAlign: 'center', marginBottom: 16, lineHeight: 20,
    },
    errorBox: {
        backgroundColor: 'rgba(255,71,87,0.15)', borderLeftWidth: 3,
        borderLeftColor: Colors.danger, padding: 12,
        borderRadius: 8, marginBottom: 12, width: '100%',
    },
    errorTexto: { color: Colors.danger, fontSize: 13 },
    inputRow: { flexDirection: 'row', gap: 8, width: '100%', marginBottom: 16 },
    input: {
        backgroundColor: Colors.surfaceLight, borderWidth: 1,
        borderColor: Colors.border, borderRadius: 12, padding: 14,
        fontSize: 15, color: Colors.text,
    },
    eyeBtn: {
        backgroundColor: Colors.surfaceLight, borderWidth: 1,
        borderColor: Colors.border, borderRadius: 12,
        padding: 14, justifyContent: 'center', alignItems: 'center',
    },
    botones: { flexDirection: 'row', gap: 10, width: '100%' },
    btnCancelar: {
        flex: 1, padding: 14, borderRadius: 12, alignItems: 'center',
        borderWidth: 1, borderColor: Colors.border,
    },
    btnCancelarTexto: { color: Colors.textSecondary, fontWeight: '600' },
    btnConfirmar: {
        flex: 1, padding: 14, borderRadius: 12,
        backgroundColor: Colors.primary, alignItems: 'center',
    },
    btnDisabled: { opacity: 0.6 },
    btnConfirmarTexto: { color: Colors.text, fontWeight: '700' },
});