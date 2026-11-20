import { supabase } from "@/services/supabase";
import type { Database } from "@/types/database.types";

export type Equipo = Database["public"]["Tables"]["equipos"]["Row"];
export type NuevoEquipo = Omit<
  Database["public"]["Tables"]["equipos"]["Insert"],
  "id_entrenador" | "id_equipo"
>;
export type ActualizarEquipo = Database["public"]["Tables"]["equipos"]["Update"];

/**
 * Obtiene todos los equipos del entrenador logueado.
 * Las políticas RLS de Supabase garantizan que solo se devuelvan los equipos propios.
 */
export async function obtenerEquipos(): Promise<Equipo[]> {
  const { data, error } = await supabase
    .from("equipos")
    .select("*")
    .order("nombre_equipo", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

/**
 * Obtiene un equipo por su ID.
 */
export async function obtenerEquipoPorId(idEquipo: number): Promise<Equipo | null> {
  const { data, error } = await supabase
    .from("equipos")
    .select("*")
    .eq("id_equipo", idEquipo)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Crea un nuevo equipo.
 * IMPORTANTE: No se envía id_entrenador; la base de datos lo asigna automáticamente con auth.uid().
 */
export async function crearEquipo(datos: NuevoEquipo): Promise<Equipo> {
  const { data, error } = await supabase
    .from("equipos")
    .insert([datos as unknown as Database["public"]["Tables"]["equipos"]["Insert"]])
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Actualiza los datos de un equipo existente.
 */
export async function actualizarEquipo(
  idEquipo: number,
  datos: ActualizarEquipo,
): Promise<Equipo> {
  const { data, error } = await supabase
    .from("equipos")
    .update(datos)
    .eq("id_equipo", idEquipo)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Obtiene la cantidad de jugadores registrados en un equipo.
 */
export async function contarJugadoresDeEquipo(idEquipo: number): Promise<number> {
  const { error, count } = await supabase
    .from("jugadores")
    .select("*", { count: "exact", head: true })
    .eq("id_equipo", idEquipo);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

/**
 * Reasigna los jugadores de un equipo a otro y luego elimina el equipo original.
 */
export async function eliminarEquipoConReasignacion(
  idEquipoAEliminar: number,
  idEquipoDestino: number,
): Promise<void> {
  const { error: reassignError } = await supabase
    .from("jugadores")
    .update({ id_equipo: idEquipoDestino })
    .eq("id_equipo", idEquipoAEliminar);

  if (reassignError) {
    throw reassignError;
  }

  const { error: deleteError } = await supabase
    .from("equipos")
    .delete()
    .eq("id_equipo", idEquipoAEliminar);

  if (deleteError) {
    throw deleteError;
  }
}

/**
 * Elimina un equipo.
 * Primero verifica que no haya jugadores asociados a este equipo.
 * Si hay dependencias, lanza un error indicando que se deben reasignar jugadores primero.
 */
export async function eliminarEquipo(idEquipo: number): Promise<void> {
  // Primero verificar si hay jugadores asociados a este equipo
  const { error: checkError, count: playerCount } = await supabase
    .from("jugadores")
    .select("*", { count: "exact", head: true })
    .eq("id_equipo", idEquipo);

  if (checkError) {
    throw checkError;
  }

  if (playerCount && playerCount > 0) {
    throw new Error(
      "No se puede eliminar el equipo porque tiene jugadores asociados. Reasigna los jugadores primero.",
    );
  }

  const { error } = await supabase
    .from("equipos")
    .delete()
    .eq("id_equipo", idEquipo);

  if (error) {
    throw error;
  }
}
