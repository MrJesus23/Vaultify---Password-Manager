import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    TextInput, Alert, ActivityIndicator
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../../constants/colors';
import { useAuth } from '../../context/AuthContext';
import {
    generarFraseAutomatica, calcularFortalezaFrase,
    configurarClaveRecuperacion, tieneClaveRecuperacion
} from '../../services/recovery.service';
import SolicitarPassword from '../../components/SolicitarPassword';

type Modo = 'elegir' | 'automatica' | 'personalizada' | 'confirmar' | 'exito';

export default function RecoveryKeyScreen() {
    const { user, claveMaestra } = useAuth();
    const [modo, setModo] = useState<Modo>('elegir');
    const [frase, setFrase] = useState<string[]>([]);
    const [inputFrase, setInputFrase] = useState('');
    const [confirmacion, setConfirmacion] = useState('');
    const [cargando, setCargando] = useState(false);
    const [yaConfigurada, setYaConfigurada] = useState(false);
    const [error, setError] = useState('');
    const [pedirPassword, setPedirPassword] = useState(false);
    const [claveLocal, setClaveLocal] = useState<string | null>(null);

    useEffect(() => {
        if (user) {
            tieneClaveRecuperacion(user.id).then(setYaConfigurada);
        }
    }, [user]);

    const fortaleza = calcularFortalezaFrase(
        inputFrase.trim().split(/\s+/).filter(p => p.length > 0)
    );
    const handleGenerarAutomatica = () => {
        const palabras = generarFraseAutomatica();
        setFrase(palabras);
        setModo('automatica');
    };

    const handleCopiarFrase = async () => {
        await Clipboard.setStringAsync(frase.join(' '));
        Alert.alert('✅ Copiado', 'Frase copiada al portapapeles. Guárdala en un lugar seguro.');
    };

    const handleValidarPersonalizada = () => {
        setError('');
        const palabras = inputFrase.trim().toLowerCase().split(/\s+/).filter(p => p.length > 0);

        if (palabras.length < 6) {
            setError('Necesitas al menos 6 palabras');
            return;
        }

        const repetidas = palabras.length !== new Set(palabras).size;
        if (repetidas) {
            setError('No puedes repetir palabras');
            return;
        }

        setFrase(palabras);
        setModo('confirmar');
    };
    const handleConfirmar = async () => {
        setError('');

        const claveDisponible = claveMaestra ?? claveLocal;

        if (!claveDisponible) {
            setPedirPassword(true);
            return;
        }

        await guardarClaveRecuperacion(claveDisponible);
    };

    const guardarClaveRecuperacion = async (clave: string) => {
        const palabrasConfirmacion = confirmacion.trim().toLowerCase()
            .split(/\s+/).filter(p => p.length > 0);

        if (palabrasConfirmacion.join(' ') !== frase.join(' ')) {
            setError('La frase no coincide. Intenta de nuevo.');
            return;
        }

        setCargando(true);
        const resultado = await configurarClaveRecuperacion(user!.id, frase, clave);
        setCargando(false);

        if (resultado.ok) {
            setModo('exito');
            setYaConfigurada(true);
        } else {
            setError(resultado.mensaje);
        }
    };
    const renderElegir = () => (
        <View style={styles.contenido}>
            <Text style={styles.icono}>🔑</Text>
            <Text style={styles.titulo}>
                {yaConfigurada ? 'Actualizar clave de recuperación' : 'Configurar clave de recuperación'}
            </Text>
            <Text style={styles.descripcion}>
                Si olvidas tu contraseña, esta frase te permitirá recuperar acceso a tu vault. Guárdala en un lugar físico seguro — nunca en digital.
            </Text>

            {yaConfigurada && (
                <View style={styles.yaConfiguradaBadge}>
                    <Text style={styles.yaConfiguradaTexto}>✅ Ya tienes una clave configurada</Text>
                </View>
            )}

            <TouchableOpacity style={styles.opcionCard} onPress={handleGenerarAutomatica}>
                <View style={styles.opcionHeader}>
                    <Text style={styles.opcionIcono}>⚡</Text>
                    <View style={styles.opcionInfo}>
                        <Text style={styles.opcionTitulo}>Generar automáticamente</Text>
                        <Text style={styles.opcionSub}>12 palabras aleatorias — máxima seguridad</Text>
                    </View>
                    <View style={styles.recomendadoBadge}>
                        <Text style={styles.recomendadoTexto}>Recomendado</Text>
                    </View>
                </View>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.opcionCard}
                onPress={() => setModo('personalizada')}
            >
                <View style={styles.opcionHeader}>
                    <Text style={styles.opcionIcono}>✏️</Text>
                    <View style={styles.opcionInfo}>
                        <Text style={styles.opcionTitulo}>Personalizar</Text>
                        <Text style={styles.opcionSub}>Crea tu propia frase — menos segura</Text>
                    </View>
                </View>
            </TouchableOpacity>

            <View style={styles.advertencia}>
                <Text style={styles.advertenciaTexto}>
                    ⚠️ Si pierdes esta frase y olvidas tu contraseña, no habrá forma de recuperar tus credenciales.
                </Text>
            </View>
        </View>
    );

    const renderAutomatica = () => (
        <View style={styles.contenido}>
            <Text style={styles.icono}>📝</Text>
            <Text style={styles.titulo}>Tu frase de recuperación</Text>
            <Text style={styles.descripcion}>
                Guarda estas 12 palabras exactamente en este orden en un lugar físico seguro.
            </Text>

            <View style={styles.fraseGrid}>
                {frase.map((palabra, index) => (
                    <View key={index} style={styles.palabraCard}>
                        <Text style={styles.palabraNumero}>{index + 1}</Text>
                        <Text style={styles.palabraTexto}>{palabra}</Text>
                    </View>
                ))}
            </View>

            <TouchableOpacity style={styles.btnCopiar} onPress={handleCopiarFrase}>
                <Text style={styles.btnCopiarTexto}>📋 Copiar frase</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.btnRegenerar}
                onPress={handleGenerarAutomatica}
            >
                <Text style={styles.btnRegenerarTexto}>🔄 Generar otra frase</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.btnPrimario}
                onPress={() => setModo('confirmar')}
            >
                <Text style={styles.btnPrimarioTexto}>Ya la guardé → Continuar</Text>
            </TouchableOpacity>
        </View>
    );

    const renderPersonalizada = () => (
        <View style={styles.contenido}>
            <Text style={styles.icono}>✏️</Text>
            <Text style={styles.titulo}>Crea tu frase</Text>
            <Text style={styles.descripcion}>
                Escribe mínimo 6 palabras separadas por espacios. No repitas palabras.
            </Text>

            {error ? (
                <View style={styles.errorBox}>
                    <Text style={styles.errorTexto}>⚠️ {error}</Text>
                </View>
            ) : null}

            <TextInput
                style={styles.inputFrase}
                placeholder="Ej: montaña río cielo tierra fuego agua viento"
                placeholderTextColor={Colors.textSecondary}
                value={inputFrase}
                onChangeText={setInputFrase}
                multiline
                autoCapitalize="none"
            />

            {inputFrase.trim().length > 0 && (
                <View style={styles.fortalezaContainer}>
                    <View style={styles.fortalezaBar}>
                        <View style={[
                            styles.fortalezaFill,
                            { width: `${fortaleza.porcentaje}%`, backgroundColor: fortaleza.color }
                        ]} />
                    </View>
                    <Text style={[styles.fortalezaTexto, { color: fortaleza.color }]}>
                        {fortaleza.mensaje}
                    </Text>
                </View>
            )}

            <Text style={styles.contadorPalabras}>
                {inputFrase.trim().split(/\s+/).filter(p => p.length > 0).length} palabras
            </Text>

            <TouchableOpacity
                style={styles.btnPrimario}
                onPress={handleValidarPersonalizada}
            >
                <Text style={styles.btnPrimarioTexto}>Continuar</Text>
            </TouchableOpacity>
        </View>
    );

    const renderConfirmar = () => (
        <View style={styles.contenido}>
            <Text style={styles.icono}>✅</Text>
            <Text style={styles.titulo}>Confirma tu frase</Text>
            <Text style={styles.descripcion}>
                Escribe tu frase de recuperación para confirmar que la guardaste correctamente.
            </Text>

            {error ? (
                <View style={styles.errorBox}>
                    <Text style={styles.errorTexto}>⚠️ {error}</Text>
                </View>
            ) : null}

            <TextInput
                style={styles.inputFrase}
                placeholder="Escribe tu frase aquí..."
                placeholderTextColor={Colors.textSecondary}
                value={confirmacion}
                onChangeText={setConfirmacion}
                multiline
                autoCapitalize="none"
            />

            <TouchableOpacity
                style={[styles.btnPrimario, cargando && styles.btnDisabled]}
                onPress={handleConfirmar}
                disabled={cargando}
            >
                {cargando
                    ? <ActivityIndicator color={Colors.text} />
                    : <Text style={styles.btnPrimarioTexto}>Confirmar y guardar</Text>
                }
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.btnSecundario}
                onPress={() => { setModo('elegir'); setConfirmacion(''); setError(''); }}
            >
                <Text style={styles.btnSecundarioTexto}>← Volver</Text>
            </TouchableOpacity>
        </View>
    );

    const renderExito = () => (
        <View style={styles.contenido}>
            <Text style={styles.icono}>🎉</Text>
            <Text style={styles.titulo}>¡Clave configurada!</Text>
            <Text style={styles.descripcion}>
                Tu clave de recuperación está lista. Recuerda que sin ella y sin tu contraseña, no podrás recuperar tu vault.
            </Text>
            <View style={styles.exitoBadge}>
                <Text style={styles.exitoTexto}>
                    🔐 Tu vault está protegido con {frase.length} palabras de recuperación
                </Text>
            </View>
        </View>
    );

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {modo === 'elegir' && renderElegir()}
            {modo === 'automatica' && renderAutomatica()}
            {modo === 'personalizada' && renderPersonalizada()}
            {modo === 'confirmar' && renderConfirmar()}
            {modo === 'exito' && renderExito()}
            <View style={{ height: 40 }} />
            <SolicitarPassword
                visible={pedirPassword}
                onExito={(clave) => {
                    setClaveLocal(clave);
                    setPedirPassword(false);
                    guardarClaveRecuperacion(clave);
                }}
                onCancelar={() => setPedirPassword(false)}
            />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    contenido: { padding: 24, alignItems: 'center' },
    icono: { fontSize: 56, marginBottom: 16, marginTop: 8 },
    titulo: {
        fontSize: 22, fontWeight: 'bold', color: Colors.text,
        textAlign: 'center', marginBottom: 10,
    },
    descripcion: {
        fontSize: 14, color: Colors.textSecondary,
        textAlign: 'center', lineHeight: 22, marginBottom: 24,
    },
    yaConfiguradaBadge: {
        backgroundColor: Colors.accent + '20', borderRadius: 12,
        padding: 12, marginBottom: 16, borderWidth: 1,
        borderColor: Colors.accent, width: '100%', alignItems: 'center',
    },
    yaConfiguradaTexto: { color: Colors.accent, fontWeight: '600', fontSize: 14 },
    opcionCard: {
        backgroundColor: Colors.surface, borderRadius: 16, padding: 16,
        width: '100%', marginBottom: 12, borderWidth: 1, borderColor: Colors.border,
    },
    opcionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    opcionIcono: { fontSize: 28 },
    opcionInfo: { flex: 1 },
    opcionTitulo: { fontSize: 15, fontWeight: '700', color: Colors.text },
    opcionSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
    recomendadoBadge: {
        backgroundColor: Colors.primary + '20', paddingHorizontal: 8,
        paddingVertical: 4, borderRadius: 8,
    },
    recomendadoTexto: { fontSize: 10, color: Colors.primary, fontWeight: '700' },
    advertencia: {
        backgroundColor: 'rgba(255,184,48,0.1)', borderRadius: 12,
        padding: 14, borderWidth: 1, borderColor: Colors.warning,
        width: '100%', marginTop: 8,
    },
    advertenciaTexto: { color: Colors.warning, fontSize: 13, lineHeight: 20 },
    fraseGrid: {
        flexDirection: 'row', flexWrap: 'wrap', gap: 8,
        justifyContent: 'center', marginBottom: 20, width: '100%',
    },
    palabraCard: {
        backgroundColor: Colors.surface, borderRadius: 10, padding: 10,
        flexDirection: 'row', alignItems: 'center', gap: 6,
        borderWidth: 1, borderColor: Colors.border, minWidth: '30%',
    },
    palabraNumero: {
        fontSize: 11, color: Colors.primary,
        fontWeight: '700', minWidth: 16,
    },
    palabraTexto: { fontSize: 13, color: Colors.text, fontWeight: '600' },
    btnCopiar: {
        backgroundColor: Colors.surfaceLight, borderRadius: 12, padding: 14,
        width: '100%', alignItems: 'center', marginBottom: 10,
        borderWidth: 1, borderColor: Colors.border,
    },
    btnCopiarTexto: { color: Colors.textSecondary, fontWeight: '600' },
    btnRegenerarTexto: { color: Colors.textSecondary, fontWeight: '600' },
    btnRegenerarContainer: {
        backgroundColor: Colors.surfaceLight, borderRadius: 12, padding: 14,
        width: '100%', alignItems: 'center', marginBottom: 10,
        borderWidth: 1, borderColor: Colors.border,
    },
    btnPrimario: {
        backgroundColor: Colors.primary, borderRadius: 12,
        padding: 16, width: '100%', alignItems: 'center', marginTop: 8,
    },
    btnDisabled: { opacity: 0.6 },
    btnPrimarioTexto: { color: Colors.text, fontWeight: '700', fontSize: 15 },
    btnSecundario: { padding: 14, alignItems: 'center', marginTop: 8 },
    btnSecundarioTexto: { color: Colors.textSecondary, fontSize: 14 },
    inputFrase: {
        backgroundColor: Colors.surfaceLight, borderWidth: 1,
        borderColor: Colors.border, borderRadius: 12, padding: 14,
        fontSize: 15, color: Colors.text, width: '100%',
        minHeight: 100, textAlignVertical: 'top', marginBottom: 12,
    },
    fortalezaContainer: { width: '100%', gap: 6, marginBottom: 8 },
    fortalezaBar: {
        width: '100%', height: 4,
        backgroundColor: Colors.border, borderRadius: 2,
    },
    fortalezaFill: { height: 4, borderRadius: 2 },
    fortalezaTexto: { fontSize: 12, fontWeight: '600' },
    contadorPalabras: {
        fontSize: 12, color: Colors.textSecondary,
        alignSelf: 'flex-end', marginBottom: 8,
    },
    errorBox: {
        backgroundColor: 'rgba(255,71,87,0.15)', borderLeftWidth: 3,
        borderLeftColor: Colors.danger, padding: 12,
        borderRadius: 8, marginBottom: 12, width: '100%',
    },
    errorTexto: { color: Colors.danger, fontSize: 14 },
    exitoBadge: {
        backgroundColor: Colors.primary + '20', borderRadius: 16,
        padding: 16, borderWidth: 1, borderColor: Colors.primary,
        width: '100%', alignItems: 'center', marginTop: 16,
    },
    exitoTexto: { color: Colors.primary, fontWeight: '600', fontSize: 14, textAlign: 'center' },
    btnRegenerar: {
        backgroundColor: Colors.surfaceLight, borderRadius: 12, padding: 14,
        width: '100%', alignItems: 'center', marginBottom: 10,
        borderWidth: 1, borderColor: Colors.border,
    },
});