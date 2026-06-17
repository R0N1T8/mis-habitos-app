import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react'; 
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const obtenerFechaHoy = () => {
  const hoy = new Date();
  return hoy.toISOString().split('T')[0]; 
};

// NUEVO: El cerebro matemático que calcula la racha en tiempo real
const calcularRacha = (fechasCompletadas) => {
  if (!fechasCompletadas || fechasCompletadas.length === 0) return 0;

  // Ordenamos las fechas de más reciente a más antigua
  const fechasOrdenadas = [...fechasCompletadas].sort().reverse();
  
  let racha = 0;
  let fechaActual = new Date();

  // 1. Miramos si está hecho hoy
  let fechaString = fechaActual.toISOString().split('T')[0];
  let indice = fechasOrdenadas.indexOf(fechaString);

  // 2. Si no está hecho hoy, perdonamos la vida y miramos si se hizo ayer
  if (indice === -1) {
    fechaActual.setDate(fechaActual.getDate() - 1);
    fechaString = fechaActual.toISOString().split('T')[0];
    indice = fechasOrdenadas.indexOf(fechaString);
  }

  // 3. Si tampoco se hizo ayer... racha muerta
  if (indice === -1) return 0;

  // 4. Si encontramos el hilo (hoy o ayer), empezamos a tirar de él hacia atrás
  while (indice !== -1) {
    racha++;
    fechaActual.setDate(fechaActual.getDate() - 1); // Retrocedemos un día
    fechaString = fechaActual.toISOString().split('T')[0];
    indice = fechasOrdenadas.indexOf(fechaString); // Buscamos si ese día anterior existe
  }

  return racha;
};

export default function App() {
  const [pantallaActiva, setPantallaActiva] = useState('inicio');
  const [temaOscuro, setTemaOscuro] = useState(false);
  const [datosCargados, setDatosCargados] = useState(false);

  const [habitos, setHabitos] = useState([]);
  const [textoNuevoHabito, setTextoNuevoHabito] = useState('');
  const fechaHoy = obtenerFechaHoy(); 

  useEffect(() => {
    const cargarMemoria = async () => {
      try {
        const datosGuardados = await AsyncStorage.getItem('misHabitosGuardados');
        const temaGuardado = await AsyncStorage.getItem('miTemaGuardado'); 

        if (datosGuardados !== null) {
          setHabitos(JSON.parse(datosGuardados));
        } else {
          // Ya no ponemos racha falsa aquí, se calculará sola
          setHabitos([
            { id: 1, nombre: 'Rutina de hipertrofia', fechasCompletadas: ['2026-06-15', '2026-06-16'] },
            { id: 2, nombre: 'Editar vídeo en DaVinci', fechasCompletadas: [] }
          ]);
        }

        if (temaGuardado !== null) {
          setTemaOscuro(JSON.parse(temaGuardado));
        }
      } catch (error) {
        console.error("Error al cargar la memoria", error);
      } finally {
        setDatosCargados(true); 
      }
    };
    cargarMemoria();
  }, []);

  useEffect(() => {
    const guardarHabitos = async () => {
      if (datosCargados) {
        try {
          await AsyncStorage.setItem('misHabitosGuardados', JSON.stringify(habitos));
        } catch (error) {
          console.error("Error al guardar los hábitos", error);
        }
      }
    };
    guardarHabitos();
  }, [habitos, datosCargados]);

  useEffect(() => {
    const guardarTema = async () => {
      if (datosCargados) {
        try {
          await AsyncStorage.setItem('miTemaGuardado', JSON.stringify(temaOscuro));
        } catch (error) {
          console.error("Error al guardar el tema", error);
        }
      }
    };
    guardarTema();
  }, [temaOscuro, datosCargados]);

  const toggleCompletado = (id) => {
    const nuevosHabitos = habitos.map(habito => {
      if (habito.id === id) {
        const yaCompletadoHoy = habito.fechasCompletadas.includes(fechaHoy);
        let nuevasFechas;
        if (yaCompletadoHoy) {
          nuevasFechas = habito.fechasCompletadas.filter(fecha => fecha !== fechaHoy);
        } else {
          nuevasFechas = [...habito.fechasCompletadas, fechaHoy];
        }
        return { ...habito, fechasCompletadas: nuevasFechas };
      }
      return habito;
    });
    setHabitos(nuevosHabitos);
  };

  const añadirHabito = () => {
    if (textoNuevoHabito.trim() === '') return;
    // Ya no guardamos una racha de adorno al crearlo
    const nuevo = { id: Date.now(), nombre: textoNuevoHabito, fechasCompletadas: [] };
    setHabitos([nuevo, ...habitos]);
    setTextoNuevoHabito('');
  };

  const eliminarHabito = (id) => {
    const listaFiltrada = habitos.filter(habito => habito.id !== id);
    setHabitos(listaFiltrada);
  };

  const confirmarEliminacion = (id, nombre) => {
    Alert.alert(
      "Eliminar hábito",
      `¿Seguro que quieres borrar "${nombre}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: () => eliminarHabito(id) }
      ]
    );
  };

  const renderCuadriculaReal = (habito) => {
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = hoy.getMonth() + 1; 
    const diasEnElMes = new Date(año, mes, 0).getDate(); 
    
    const diasTotales = Array.from({ length: diasEnElMes }, (_, i) => i + 1);
    
    const semanas = [];
    for (let i = 0; i < diasTotales.length; i += 7) {
      semanas.push(diasTotales.slice(i, i + 7));
    }

    return (
      <View style={styles.contenedorCuadricula}>
        {semanas.map((semana, index) => (
          <View key={index} style={styles.filaSemana}>
            {semana.map(dia => {
              const mesStr = mes < 10 ? `0${mes}` : mes;
              const diaStr = dia < 10 ? `0${dia}` : dia;
              const fechaCuadro = `${año}-${mesStr}-${diaStr}`;
              const cumplido = habito.fechasCompletadas.includes(fechaCuadro); 

              return (
                <View 
                  key={dia} 
                  style={[
                    styles.cuadroDia, 
                    temaOscuro && styles.cuadroDiaOscuro, 
                    cumplido && styles.cuadroDiaCumplido
                  ]}
                >
                  <Text style={[styles.textoDia, temaOscuro && styles.textoSecundarioOscuro]}>{dia}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  if (!datosCargados) return null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.container, temaOscuro && styles.containerOscuro]}>
      <View style={styles.cabecera}>
        <Text style={[styles.titulo, temaOscuro && styles.textoOscuro]}>
          {pantallaActiva === 'inicio' ? 'Mis Hábitos' : 'Mi Progreso'}
        </Text>
        <TouchableOpacity onPress={() => setTemaOscuro(!temaOscuro)} style={styles.botonTema}>
          <Text style={styles.textoBotonTema}>{temaOscuro ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
      </View>

      {pantallaActiva === 'inicio' && (
        <View style={styles.pantalla}>
          <ScrollView style={styles.lista}>
            {habitos.map((habito) => {
              const completadoHoy = habito.fechasCompletadas.includes(fechaHoy);
              const rachaActual = calcularRacha(habito.fechasCompletadas); // CALCULAMOS EN TIEMPO REAL

              return (
                <View key={habito.id} style={[styles.tarjetaHabito, temaOscuro && styles.tarjetaOscura, completadoHoy && styles.tarjetaCompletada]}>
                  <TouchableOpacity 
                    style={styles.infoHabito}
                    onLongPress={() => confirmarEliminacion(habito.id, habito.nombre)}
                    delayLongPress={500}
                  >
                    <Text style={[styles.nombreHabito, temaOscuro && styles.textoOscuro, completadoHoy && styles.textoCompletado]}>
                      {habito.nombre}
                    </Text>
                    {/* MOSTRAMOS EL NÚMERO REAL */}
                    <Text style={[styles.racha, temaOscuro && styles.textoSecundarioOscuro]}>Racha: {rachaActual} días 🔥</Text>
                  </TouchableOpacity>
                  
                  <View style={styles.botonesAccion}>
                    <TouchableOpacity 
                      style={[styles.botonCheck, temaOscuro && styles.botonCheckOscuro, completadoHoy && styles.botonCheckCompletado]}
                      onPress={() => toggleCompletado(habito.id)}
                    >
                      <Text style={styles.textoBotonCheck}>{completadoHoy ? '✓' : ''}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.zonaAñadir}>
            <TextInput 
              style={[styles.input, temaOscuro && styles.inputOscuro]}
              placeholder="Nuevo hábito..."
              placeholderTextColor={temaOscuro ? '#888' : '#ccc'}
              value={textoNuevoHabito}
              onChangeText={texto => setTextoNuevoHabito(texto)}
            />
            <TouchableOpacity style={[styles.botonAñadirPequeño, temaOscuro && styles.botonAñadirOscuro]} onPress={añadirHabito}>
              <Text style={styles.textoBotonAñadir}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {pantallaActiva === 'estadisticas' && (
        <View style={styles.pantalla}>
          <ScrollView style={styles.lista}>
            {habitos.map(habito => (
              <View key={habito.id} style={[styles.tarjetaEstadistica, temaOscuro && styles.tarjetaOscura]}>
                <Text style={[styles.nombreHabitoEstadistica, temaOscuro && styles.textoOscuro]}>{habito.nombre}</Text>
                {renderCuadriculaReal(habito)} 
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={[styles.barraNavegacion, temaOscuro && styles.barraNavegacionOscura]}>
        <TouchableOpacity style={[styles.botonNav, pantallaActiva === 'inicio' && (temaOscuro ? styles.botonNavActivoOscuro : styles.botonNavActivo)]} onPress={() => setPantallaActiva('inicio')}>
          <Text style={[styles.textoNav, temaOscuro && styles.textoSecundarioOscuro, pantallaActiva === 'inicio' && (temaOscuro ? styles.textoNavActivoOscuro : styles.textoNavActivo)]}>Hábitos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.botonNav, pantallaActiva === 'estadisticas' && (temaOscuro ? styles.botonNavActivoOscuro : styles.botonNavActivo)]} onPress={() => setPantallaActiva('estadisticas')}>
          <Text style={[styles.textoNav, temaOscuro && styles.textoSecundarioOscuro, pantallaActiva === 'estadisticas' && (temaOscuro ? styles.textoNavActivoOscuro : styles.textoNavActivo)]}>Progreso</Text>
        </TouchableOpacity>
      </View>

      <StatusBar style={temaOscuro ? 'light' : 'dark'} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', paddingTop: 50 },
  pantalla: { flex: 1, paddingHorizontal: 20 },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  titulo: { fontSize: 32, fontWeight: 'bold', color: '#333' },
  botonTema: { backgroundColor: '#e0e0e0', padding: 8, borderRadius: 20 },
  textoBotonTema: { fontSize: 20 },
  lista: { flex: 1 },
  tarjetaHabito: { backgroundColor: '#fff', padding: 20, borderRadius: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  tarjetaCompletada: { opacity: 0.4 },
  infoHabito: { flex: 1 },
  nombreHabito: { fontSize: 18, fontWeight: '600', color: '#333' },
  textoCompletado: { textDecorationLine: 'line-through', color: '#888' },
  racha: { fontSize: 14, color: '#666', marginTop: 5 },
  botonesAccion: { flexDirection: 'row', alignItems: 'center' },
  botonCheck: { backgroundColor: '#e0e0e0', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  botonCheckCompletado: { backgroundColor: '#4CAF50' },
  textoBotonCheck: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  zonaAñadir: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  input: { flex: 1, backgroundColor: '#fff', color: '#333', padding: 15, borderRadius: 10, fontSize: 16, marginRight: 10, borderWidth: 1, borderColor: '#ddd' },
  botonAñadirPequeño: { backgroundColor: '#000', width: 55, height: 55, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  textoBotonAñadir: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  barraNavegacion: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#eee', paddingBottom: Platform.OS === 'ios' ? 30 : 10, paddingTop: 10 },
  botonNav: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  botonNavActivo: { borderBottomWidth: 3, borderColor: '#000' },
  textoNav: { fontSize: 16, color: '#888', fontWeight: '600' },
  textoNavActivo: { color: '#000' },
  tarjetaEstadistica: { backgroundColor: '#fff', padding: 20, borderRadius: 15, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  nombreHabitoEstadistica: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  contenedorCuadricula: { flexDirection: 'column', alignItems: 'center', gap: 6 },
  filaSemana: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  cuadroDia: { width: 30, height: 30, backgroundColor: '#eee', borderRadius: 5, justifyContent: 'center', alignItems: 'center' },
  cuadroDiaCumplido: { backgroundColor: '#4CAF50' },
  textoDia: { fontSize: 10, color: '#666' },
  containerOscuro: { backgroundColor: '#121212' },
  textoOscuro: { color: '#ffffff' },
  textoSecundarioOscuro: { color: '#aaaaaa' },
  tarjetaOscura: { backgroundColor: '#1e1e1e', shadowColor: '#000' },
  inputOscuro: { backgroundColor: '#1e1e1e', borderColor: '#333', color: '#fff' },
  botonAñadirOscuro: { backgroundColor: '#333' },
  botonCheckOscuro: { backgroundColor: '#333' },
  barraNavegacionOscura: { backgroundColor: '#1e1e1e', borderColor: '#333' },
  botonNavActivoOscuro: { borderColor: '#ffffff' },
  textoNavActivoOscuro: { color: '#ffffff' },
  cuadroDiaOscuro: { backgroundColor: '#333' }
});