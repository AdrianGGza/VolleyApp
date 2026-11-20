import { Colors, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
  actualizarEquipo,
  contarJugadoresDeEquipo,
  crearEquipo,
  eliminarEquipo,
  eliminarEquipoConReasignacion,
  obtenerEquipos,
  type Equipo,
} from "@/services/equipos.services";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { SkeletonLoader } from "@/components/skeleton-loader";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);

  // Estado del modal de creación / edición de equipo
  const [modalVisible, setModalVisible] = useState(false);
  const [equipoEnEdicion, setEquipoEnEdicion] = useState<Equipo | null>(null);
  const [nombreEquipo, setNombreEquipo] = useState("");
  const [categoriaEquipo, setCategoriaEquipo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // Estado del modal de reasignación al eliminar equipo
  const [modalReasignarVisible, setModalReasignarVisible] = useState(false);
  const [equipoAEliminar, setEquipoAEliminar] = useState<Equipo | null>(null);
  const [cantidadJugadoresAEliminar, setCantidadJugadoresAEliminar] = useState(0);
  const [equipoDestinoSeleccionado, setEquipoDestinoSeleccionado] = useState<number | null>(null);
  const [guardandoReasignacion, setGuardandoReasignacion] = useState(false);
  const [errorReasignar, setErrorReasignar] = useState<string | null>(null);

  const cargarEquipos = useCallback(async () => {
    try {
      const data = await obtenerEquipos();
      setEquipos(data);
    } catch {
      Alert.alert(
        "Error",
        "No se pudieron cargar los equipos. Verifica tu conexión a internet.",
      );
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    cargarEquipos();
  }, [cargarEquipos]);

  const onRefresh = () => {
    setRefrescando(true);
    cargarEquipos();
  };

  const abrirModalCrear = () => {
    setEquipoEnEdicion(null);
    setNombreEquipo("");
    setCategoriaEquipo("");
    setErrorModal(null);
    setModalVisible(true);
  };

  const abrirModalEditar = (equipo: Equipo) => {
    setEquipoEnEdicion(equipo);
    setNombreEquipo(equipo.nombre_equipo ?? "");
    setCategoriaEquipo(equipo.categoria_equipo ?? "");
    setErrorModal(null);
    setModalVisible(true);
  };

  const handleGuardarEquipo = async () => {
    setErrorModal(null);
    const nombreLimpio = nombreEquipo.trim();
    const categoriaLimpia = categoriaEquipo.trim();

    if (!nombreLimpio) {
      setErrorModal("El nombre del equipo es obligatorio.");
      return;
    }

    setGuardando(true);
    try {
      if (equipoEnEdicion) {
        const actualizado = await actualizarEquipo(equipoEnEdicion.id_equipo, {
          nombre_equipo: nombreLimpio,
          categoria_equipo: categoriaLimpia || null,
        });

        setEquipos((prev) =>
          prev.map((item) =>
            item.id_equipo === actualizado.id_equipo ? actualizado : item,
          ),
        );
      } else {
        const nuevo = await crearEquipo({
          nombre_equipo: nombreLimpio,
          categoria_equipo: categoriaLimpia || null,
        });

        setEquipos((prev) => [nuevo, ...prev]);
      }

      setNombreEquipo("");
      setCategoriaEquipo("");
      setModalVisible(false);
      setEquipoEnEdicion(null);
    } catch {
      setErrorModal(
        equipoEnEdicion
          ? "No se pudo actualizar el equipo. Intenta nuevamente."
          : "No se pudo crear el equipo. Intenta nuevamente.",
      );
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = async (equipo: Equipo) => {
    try {
      const cantidad = await contarJugadoresDeEquipo(equipo.id_equipo);
      if (cantidad === 0) {
        Alert.alert(
          "Eliminar equipo",
          `¿Estás seguro de que deseas eliminar a "${equipo.nombre_equipo}"? Esta acción no se puede deshacer.`,
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Eliminar",
              style: "destructive",
              onPress: async () => {
                try {
                  await eliminarEquipo(equipo.id_equipo);
                  setEquipos((prev) =>
                    prev.filter((item) => item.id_equipo !== equipo.id_equipo),
                  );
                } catch (error: any) {
                  Alert.alert(
                    "Error",
                    error.message || "No se pudo eliminar el equipo. Intenta nuevamente.",
                  );
                }
              },
            },
          ],
        );
      } else {
        // El equipo tiene jugadores registrados
        const otrosEquipos = equipos.filter((e) => e.id_equipo !== equipo.id_equipo);
        if (otrosEquipos.length === 0) {
          Alert.alert(
            "Reasignación requerida",
            `El equipo "${equipo.nombre_equipo}" tiene ${cantidad} ${
              cantidad === 1 ? "atleta registrado" : "atletas registrados"
            } y no tienes otro equipo al cual transferirlos.\n\nPara no perder sus evaluaciones y datos de rendimiento, crea primero un nuevo equipo o elimina a los atletas de su plantilla individualmente.`,
          );
        } else {
          setEquipoAEliminar(equipo);
          setCantidadJugadoresAEliminar(cantidad);
          setEquipoDestinoSeleccionado(otrosEquipos[0].id_equipo);
          setErrorReasignar(null);
          setModalReasignarVisible(true);
        }
      }
    } catch {
      Alert.alert("Error", "No se pudo verificar la plantilla del equipo.");
    }
  };

  const handleEjecutarReasignacionYEliminar = async () => {
    if (!equipoAEliminar || !equipoDestinoSeleccionado) return;

    setGuardandoReasignacion(true);
    setErrorReasignar(null);
    try {
      await eliminarEquipoConReasignacion(
        equipoAEliminar.id_equipo,
        equipoDestinoSeleccionado,
      );
      setEquipos((prev) =>
        prev.filter((item) => item.id_equipo !== equipoAEliminar.id_equipo),
      );
      setModalReasignarVisible(false);
      setEquipoAEliminar(null);
    } catch {
      setErrorReasignar(
        "No se pudo reasignar a los atletas ni eliminar el equipo. Intenta nuevamente.",
      );
    } finally {
      setGuardandoReasignacion(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
      >
        {/* Encabezado con carácter deportivo («Court & Ball») */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.kicker, { color: theme.primary }]}>
              TEMPORADA 2026
            </Text>
            <Text style={[styles.title, { color: theme.text }]}>Equipos</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {equipos.length === 1
                ? "1 equipo registrado"
                : `${equipos.length} equipos registrados`}
            </Text>
          </View>

          <Pressable
            onPress={abrirModalCrear}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: theme.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Crear nuevo equipo"
          >
            <SymbolView
              name={{ ios: "plus", android: "add", web: "add" }}
              size={18}
              tintColor={theme.primaryText}
            />
            <Text style={[styles.primaryButtonText, { color: theme.primaryText }]}>
              Nuevo
            </Text>
          </Pressable>
        </View>

        {/* Estado de carga */}
        {cargando ? (
          <View style={styles.loadingContainer}>
            <SkeletonLoader variant="card" width="100%" height={150} lines={1} />
            <SkeletonLoader variant="card" width="100%" height={150} lines={1} />
            <SkeletonLoader variant="card" width="100%" height={150} lines={1} />
          </View>
        ) : equipos.length === 0 ? (
          /* Estado Vacío (Empty State con personalidad y dirección estética) */
          <View
            style={[
              styles.emptyStateContainer,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View
              style={[
                styles.emptyIconBadge,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              <SymbolView
                name={{
                  ios: "sportscourt.fill",
                  android: "sports_volleyball",
                  web: "sports_volleyball",
                }}
                size={36}
                tintColor={theme.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Tu temporada empieza con un equipo
            </Text>
            <Text
              style={[styles.emptyDescription, { color: theme.textSecondary }]}
            >
              Registra tu primer equipo para organizar la plantilla de jugadores,
              definir sus posiciones y planificar los entrenamientos en cancha.
            </Text>
            <Pressable
              onPress={abrirModalCrear}
              style={({ pressed }) => [
                styles.emptyActionButton,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.emptyActionText,
                  { color: theme.primaryText },
                ]}
              >
                Crear primer equipo
              </Text>
            </Pressable>
          </View>
        ) : (
          /* Cuadrícula / Lista de Equipos */
          <View style={styles.teamsList}>
            {equipos.map((equipo) => (
              <Pressable
                key={equipo.id_equipo}
                onPress={() => router.push(`/equipo/${equipo.id_equipo}` as any)}
                style={({ pressed }) => [
                  styles.teamCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    opacity: pressed ? 0.92 : 1,
                    transform: [{ scale: pressed ? 0.99 : 1 }],
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Ver plantilla del equipo ${equipo.nombre_equipo}`}
              >
                <View style={styles.teamCardTop}>
                  <View style={styles.teamBadgeContainer}>
                    <View
                      style={[
                        styles.teamAccentBar,
                        { backgroundColor: theme.primary },
                      ]}
                    />
                    <View style={styles.teamInfo}>
                      <Text
                        style={[styles.teamName, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {equipo.nombre_equipo}
                      </Text>
                      {equipo.categoria_equipo ? (
                        <View
                          style={[
                            styles.categoryBadge,
                            { backgroundColor: theme.backgroundElement },
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {equipo.categoria_equipo}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.cardActionsRow}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        abrirModalEditar(equipo);
                      }}
                      style={({ pressed }) => [
                        styles.actionIconButton,
                        { opacity: pressed ? 0.5 : 1 },
                      ]}
                      hitSlop={8}
                      accessibilityLabel="Editar equipo"
                    >
                      <SymbolView
                        name={{
                          ios: "pencil",
                          android: "edit",
                          web: "edit",
                        }}
                        size={17}
                        tintColor={theme.textSecondary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        confirmarEliminar(equipo);
                      }}
                      style={({ pressed }) => [
                        styles.actionIconButton,
                        { opacity: pressed ? 0.5 : 1 },
                      ]}
                      hitSlop={8}
                      accessibilityLabel="Eliminar equipo"
                    >
                      <SymbolView
                        name={{
                          ios: "trash",
                          android: "delete",
                          web: "delete",
                        }}
                        size={17}
                        tintColor={theme.error}
                      />
                    </Pressable>
                  </View>
                </View>

                {/* Pie de tarjeta con acceso a plantilla */}
                <View
                  style={[
                    styles.teamCardFooter,
                    { borderTopColor: theme.border },
                  ]}
                >
                  <View style={styles.playersCountRow}>
                    <SymbolView
                      name={{
                        ios: "sportscourt",
                        android: "sports_volleyball",
                        web: "sports_volleyball",
                      }}
                      size={16}
                      tintColor={theme.accent}
                    />
                    <Text
                      style={[
                        styles.playersCountText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Ver plantilla de jugadores
                    </Text>
                  </View>

                  <View style={styles.cardArrow}>
                    <SymbolView
                      name={{
                        ios: "chevron.right",
                        android: "chevron_right",
                        web: "chevron_right",
                      }}
                      size={14}
                      tintColor={theme.textSecondary}
                    />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal de Alta de Equipo */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!guardando) setModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <Pressable
            style={styles.modalDismissArea}
            onPress={() => {
              if (!guardando) setModalVisible(false);
            }}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalPretitle, { color: theme.primary }]}>
                  {equipoEnEdicion ? "ACTUALIZAR DATOS" : "NUEVO REGISTRO"}
                </Text>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {equipoEnEdicion ? "Editar equipo" : "Crear equipo"}
                </Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                disabled={guardando}
                hitSlop={8}
              >
                <SymbolView
                  name={{
                    ios: "xmark.circle.fill",
                    android: "close",
                    web: "close",
                  }}
                  size={24}
                  tintColor={theme.textSecondary}
                />
              </Pressable>
            </View>

            {errorModal ? (
              <View
                style={[
                  styles.modalErrorContainer,
                  { backgroundColor: "rgba(255, 59, 48, 0.1)" },
                ]}
              >
                <Text style={[styles.modalErrorText, { color: theme.error }]}>
                  {errorModal}
                </Text>
              </View>
            ) : null}

            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: theme.text }]}>
                Nombre del equipo *
              </Text>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="Ej. Águilas Voleibol Club"
                placeholderTextColor={theme.textSecondary}
                value={nombreEquipo}
                onChangeText={setNombreEquipo}
                editable={!guardando}
                autoFocus
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: theme.text }]}>
                Categoría (opcional)
              </Text>
              <TextInput
                style={[
                  styles.formInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="Ej. Juvenil Mayor, Libre Varonil"
                placeholderTextColor={theme.textSecondary}
                value={categoriaEquipo}
                onChangeText={setCategoriaEquipo}
                editable={!guardando}
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setModalVisible(false)}
                disabled={guardando}
                style={[
                  styles.cancelButton,
                  { borderColor: theme.border },
                ]}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                onPress={handleGuardarEquipo}
                disabled={guardando}
                style={[
                  styles.confirmButton,
                  {
                    backgroundColor: theme.primary,
                    opacity: guardando ? 0.6 : 1,
                  },
                ]}
              >
                {guardando ? (
                  <ActivityIndicator size="small" color={theme.primaryText} />
                ) : (
                  <Text
                    style={[
                      styles.confirmButtonText,
                      { color: theme.primaryText },
                    ]}
                  >
                    {equipoEnEdicion ? "Guardar cambios" : "Guardar equipo"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal de Reasignación de Jugadores al Eliminar Equipo */}
      <Modal
        visible={modalReasignarVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!guardandoReasignacion) setModalReasignarVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <Pressable
            style={styles.modalDismissArea}
            onPress={() => {
              if (!guardandoReasignacion) setModalReasignarVisible(false);
            }}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={[styles.modalPretitle, { color: theme.error }]}>
                  REASIGNACIÓN DE ATLETAS
                </Text>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Eliminar equipo
                </Text>
              </View>
              <Pressable
                onPress={() => setModalReasignarVisible(false)}
                disabled={guardandoReasignacion}
                hitSlop={8}
              >
                <SymbolView
                  name={{
                    ios: "xmark.circle.fill",
                    android: "close",
                    web: "close",
                  }}
                  size={24}
                  tintColor={theme.textSecondary}
                />
              </Pressable>
            </View>

            <Text style={[styles.modalHelpText, { color: theme.textSecondary }]}>
              "{equipoAEliminar?.nombre_equipo}" tiene{" "}
              <Text style={{ color: theme.text, fontWeight: "700" }}>
                {cantidadJugadoresAEliminar}{" "}
                {cantidadJugadoresAEliminar === 1 ? "atleta registrado" : "atletas registrados"}
              </Text>
              . Para no perder sus evaluaciones y datos de rendimiento,
              selecciona el equipo al que deseas transferirlos antes de eliminarlo:
            </Text>

            {errorReasignar ? (
              <View
                style={[
                  styles.modalErrorContainer,
                  { backgroundColor: "rgba(255, 59, 48, 0.1)" },
                ]}
              >
                <Text style={[styles.modalErrorText, { color: theme.error }]}>
                  {errorReasignar}
                </Text>
              </View>
            ) : null}

            <ScrollView style={styles.equiposDestinoScroll} showsVerticalScrollIndicator={false}>
              {equipos
                .filter((e) => e.id_equipo !== equipoAEliminar?.id_equipo)
                .map((eq) => {
                  const seleccionado = equipoDestinoSeleccionado === eq.id_equipo;
                  return (
                    <Pressable
                      key={eq.id_equipo}
                      onPress={() => setEquipoDestinoSeleccionado(eq.id_equipo)}
                      style={[
                        styles.equipoDestinoItem,
                        {
                          backgroundColor: seleccionado
                            ? "rgba(255, 184, 0, 0.12)"
                            : theme.backgroundElement,
                          borderColor: seleccionado ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.equipoDestinoNombre, { color: theme.text }]}>
                          {eq.nombre_equipo}
                        </Text>
                        {eq.categoria_equipo ? (
                          <Text
                            style={[
                              styles.equipoDestinoCategoria,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {eq.categoria_equipo}
                          </Text>
                        ) : null}
                      </View>
                      {seleccionado && (
                        <SymbolView
                          name={{
                            ios: "checkmark.circle.fill",
                            android: "check_circle",
                            web: "check_circle",
                          }}
                          size={22}
                          tintColor={theme.primary}
                        />
                      )}
                    </Pressable>
                  );
                })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setModalReasignarVisible(false)}
                disabled={guardandoReasignacion}
                style={[styles.cancelButton, { borderColor: theme.border }]}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                onPress={handleEjecutarReasignacionYEliminar}
                disabled={guardandoReasignacion || !equipoDestinoSeleccionado}
                style={[
                  styles.confirmButton,
                  {
                    backgroundColor: theme.error,
                    opacity: guardandoReasignacion || !equipoDestinoSeleccionado ? 0.6 : 1,
                  },
                ]}
              >
                {guardandoReasignacion ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={[styles.confirmButtonText, { color: "#FFFFFF" }]}>
                    Transferir y eliminar
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.five,
  },
  kicker: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "500",
    marginTop: 2,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    marginTop: 4,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  loadingContainer: {
    paddingVertical: Spacing.six,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: "500",
  },
  emptyStateContainer: {
    borderWidth: 1,
    borderRadius: 20,
    padding: Spacing.five,
    alignItems: "center",
    marginTop: Spacing.three,
  },
  emptyIconBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: Spacing.five,
    paddingHorizontal: Spacing.two,
  },
  emptyActionButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  emptyActionText: {
    fontSize: 16,
    fontWeight: "700",
  },
  teamsList: {
    gap: Spacing.three,
  },
  teamCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  teamCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.four,
  },
  teamBadgeContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  teamAccentBar: {
    width: 4,
    height: 38,
    borderRadius: 2,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  deleteButton: {
    padding: 8,
  },
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionIconButton: {
    padding: 8,
  },
  teamCardFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: Spacing.four,
  },
  playersCountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  playersCountText: {
    fontSize: 14,
    fontWeight: "500",
  },
  cardArrow: {
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  modalDismissArea: {
    flex: 1,
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Platform.OS === "ios" ? 40 : Spacing.four,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.four,
  },
  modalPretitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
  },
  modalErrorContainer: {
    borderRadius: 10,
    padding: 10,
    marginBottom: Spacing.three,
  },
  modalErrorText: {
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
  formGroup: {
    marginBottom: Spacing.four,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  formInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: "500",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: Spacing.two,
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  confirmButton: {
    flex: 2,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  modalHelpText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: Spacing.three,
  },
  equiposDestinoScroll: {
    maxHeight: 220,
    marginVertical: Spacing.two,
  },
  equipoDestinoItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  equipoDestinoNombre: {
    fontSize: 15,
    fontWeight: "700",
  },
  equipoDestinoCategoria: {
    fontSize: 12,
    marginTop: 2,
  },
});
