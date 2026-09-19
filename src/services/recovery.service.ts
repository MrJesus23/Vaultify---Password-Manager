import CryptoJS from "crypto-js";
import { supabase } from "../lib/supabase";
import { PALABRAS_RECUPERACION } from "../constants/palabrasRecuperacion";

export const generarFraseAutomatica = (): string[] => {
    const palabras: string[] = [];
    const disponibles = [...PALABRAS_RECUPERACION];

    for (let i = 0; i < 12; i++) {
        const indice = Math.floor(Math.random() * disponibles.length);
        palabras.push(disponibles[indice]);
        disponibles.splice(indice, 1);
    }
    return palabras;
};

export const calcularFortalezaFrase = (palabras: string[]): {
    nivel: "Débil" | "Media" | "Fuerte" | "Muy Fuerte";
    color: string;
    porcentaje: number;
    mensaje: string;
} => {
    const cantidadPalabras = palabras.length;
    const hayRepetidas = palabras.length !== new Set(palabras).size;

    if (hayRepetidas) {
        return {
            nivel: "Débil",
            color: "#FF4757",
            porcentaje: 10,
            mensaje: "No repitas palabras.",
        };
    }

    if (cantidadPalabras < 4) {
        return {
            nivel: "Débil",
            color: "#FF4757",
            porcentaje: 20,
            mensaje: "El tamaño si importa. Agrega más palabras.",
        };
    }

    if (cantidadPalabras < 6) {
        return {
            nivel: "Media",
            color: "#FFB830",
            porcentaje: 50,
            mensaje: "Es aceptable pero recomendamos más palabras.",
        };
    }

    if (cantidadPalabras < 9) {
        return {
            nivel: "Fuerte",
            color: "#00D4AA",
            porcentaje: 75,
            mensaje: "Es una buena frase de recuperación.",
        };
    }
    return {
        nivel: "Muy Fuerte",
        color: "#6C63FF",
        porcentaje: 100,
        mensaje: "¡Excelente frase de recuperación!",
    };
};

export const configurarClaveRecuperacion = async (
    usuarioId: string,
    frase: string[],
    claveMaestra: string
): Promise<{ ok: boolean; mensaje: string }> => {
    try {
        const fraseString = frase.join(" ").toLowerCase().trim();
        const claveRecuperacion = CryptoJS.SHA256(fraseString).toString();
        const claveMaestraEncriptada = CryptoJS.AES.encrypt(claveMaestra, claveRecuperacion).toString();

        const { error } = await supabase
            .from('perfiles')
            .upsert({
                usuario_id: usuarioId,
                clave_maestra_encriptada: claveMaestraEncriptada,
                recuperacion_configurada: true,
                updated_at: new Date().toISOString(),
            }, {
                onConflict: 'usuario_id'
            });

        if (error) throw error;
        return { ok: true, mensaje: "Clave de recuperación configurada correctamente" };

    } catch (error) {
        console.error("Error al configurar la clave de recuperación:", error);
        return { ok: false, mensaje: "Error al configurar la clave de recuperación" };
    }
};

export const recuperarConFrase = async (
    usuarioId: string,
    frase: string[],
): Promise<{ ok: boolean; claveMaestra?: string; mensaje: string }> => {
    try {
        const { data, error } = await supabase
            .from("perfiles")
            .select("clave_maestra_encriptada")
            .eq("usuario_id", usuarioId)
            .single();

        if (error || !data?.clave_maestra_encriptada) {
            return { ok: false, mensaje: "No tienes una clave de recuperación configurada" };
        }

        const fraseString = frase.join(" ").toLowerCase().trim();
        const claveRecuperacion = CryptoJS.SHA256(fraseString).toString();

        const decrypted = CryptoJS.AES.decrypt(data.clave_maestra_encriptada, claveRecuperacion);
        const claveMaestra = decrypted.toString(CryptoJS.enc.Utf8);

        if (!claveMaestra) {
            return { ok: false, mensaje: "Frase de recuperación incorrecta" };
        }

        return { ok: true, claveMaestra, mensaje: "Identidad verificada correctamente" };
    } catch {
        return { ok: false, mensaje: "Frase de recuperación incorrecta" };
    }
};

export const tieneClaveRecuperacion = async (usuarioId: string): Promise<boolean> => {
    const { data } = await supabase
        .from("perfiles")
        .select("recuperacion_configurada")
        .eq("usuario_id", usuarioId)
        .single();

    return data?.recuperacion_configurada ?? false;
};