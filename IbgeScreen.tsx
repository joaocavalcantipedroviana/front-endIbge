import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { buscarCenso, buscarEstados, buscarMunicipios, normalizar, Censo, Estado, Municipio } from '../api';
import { Aviso, Botao, DetalhesMunicipio, Estatistica, Etiqueta, Opcao, abreviar, cartao, cores, formatar } from '../ui';

// Mostra os estados do IBGE (com população). Ao tocar em um, mostra o resumo do estado
// e a lista de municípios; ao tocar em um município, abre os detalhes dele.
export default function IbgeScreen() {
  const [estados, setEstados] = useState<Estado[]>([]);
  const [censoEstados, setCensoEstados] = useState<Record<string, Censo>>({});
  const [escolhido, setEscolhido] = useState<Estado | null>(null);
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [censoMunicipios, setCensoMunicipios] = useState<Record<string, Censo>>({});
  const [aberto, setAberto] = useState<Municipio | null>(null); // município com detalhes abertos
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<'nome' | 'populacao'>('nome');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Carrega os estados quando a tela abre.
  useEffect(() => {
    carregarEstados();
  }, []);

  async function carregarEstados() {
    try {
      setErro('');
      setCarregando(true);
      setEstados(await buscarEstados());
      // População é um "extra": se falhar, o app continua funcionando sem ela.
      buscarCenso('N3[all]').then(setCensoEstados).catch(() => {});
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  // Ao tocar em um estado: busca os municípios dele e os dados do Censo.
  async function abrirEstado(estado: Estado) {
    try {
      setErro('');
      setBusca('');
      setOrdem('nome');
      setMunicipios([]);
      setCensoMunicipios({});
      setEscolhido(estado);
      setCarregando(true);
      setMunicipios(await buscarMunicipios(estado.sigla));
      buscarCenso(`N6[N3[${estado.id}]]`).then(setCensoMunicipios).catch(() => {});
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  function voltar() {
    setEscolhido(null);
    setBusca('');
    setErro('');
  }

  // Lista atual (estados ou municípios), filtrada pela busca e ordenada.
  const lista: (Estado | Municipio)[] = escolhido ? municipios : estados;
  const filtrados = useMemo(() => {
    const achados = lista.filter((item) => normalizar(item.nome).includes(normalizar(busca)));
    if (escolhido && ordem === 'populacao') {
      return [...achados].sort(
        (a, b) => (censoMunicipios[b.id]?.populacao ?? 0) - (censoMunicipios[a.id]?.populacao ?? 0)
      );
    }
    return achados;
  }, [lista, busca, ordem, censoMunicipios, escolhido]);

  const resumo = escolhido ? censoEstados[escolhido.id] : undefined;

  return (
    <View style={styles.tela}>
      {escolhido && (
        <View style={styles.cabecalho}>
          <Pressable onPress={voltar} style={styles.voltar} accessibilityRole="button">
            <Ionicons name="chevron-back" size={20} color={cores.azul} />
            <Text style={styles.voltarTexto}>Estados</Text>
          </Pressable>
          <View style={styles.linhaTitulo}>
            <Text style={styles.titulo}>{escolhido.nome}</Text>
            <Etiqueta texto={escolhido.sigla} />
          </View>
          <Text style={styles.sub}>Região {escolhido.regiao.nome}</Text>

          {/* Resumo do estado */}
          <View style={styles.estatisticas}>
            <Estatistica valor={municipios.length ? String(municipios.length) : '–'} rotulo="municípios" />
            <Estatistica valor={resumo?.populacao ? abreviar(resumo.populacao) : '–'} rotulo="habitantes (2022)" />
            <Estatistica valor={resumo?.area ? `${formatar(resumo.area)} km²` : '–'} rotulo="de área" />
          </View>
        </View>
      )}

      <TextInput
        style={styles.busca}
        placeholder={escolhido ? 'Buscar município' : 'Buscar estado'}
        placeholderTextColor={cores.textoClaro}
        value={busca}
        onChangeText={setBusca}
        autoCorrect={false}
        clearButtonMode="while-editing"
      />

      {/* Ordenação dos municípios */}
      {escolhido && !carregando && !erro && (
        <View style={styles.opcoes}>
          <Opcao titulo="A–Z" ativo={ordem === 'nome'} onPress={() => setOrdem('nome')} />
          <Opcao titulo="Mais populosos" ativo={ordem === 'populacao'} onPress={() => setOrdem('populacao')} />
        </View>
      )}

      {carregando || erro ? (
        <Aviso
          carregando={carregando}
          erro={erro}
          aoTentarDeNovo={escolhido ? () => abrirEstado(escolhido) : carregarEstados}
        />
      ) : (
        <FlatList
          data={filtrados}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 10 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Aviso vazio="Nada encontrado para essa busca." />}
          renderItem={({ item }) => {
            // Cartão de estado
            if ('sigla' in item) {
              const populacao = censoEstados[item.id]?.populacao;
              return (
                <Pressable
                  style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}
                  onPress={() => abrirEstado(item)}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.itemTitulo}>{item.nome}</Text>
                    <Text style={styles.itemSub}>
                      Região {item.regiao.nome}
                      {populacao ? ` · ${abreviar(populacao)} hab.` : ''}
                    </Text>
                  </View>
                  <Etiqueta texto={item.sigla} />
                  <Ionicons name="chevron-forward" size={20} color={cores.textoClaro} />
                </Pressable>
              );
            }

            // Cartão de município
            const populacao = censoMunicipios[item.id]?.populacao;
            const detalhes = [
              populacao ? `${formatar(populacao)} hab.` : '',
              item.microrregiao ? `Microrregião ${item.microrregiao.nome}` : '',
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <Pressable
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}
                onPress={() => setAberto(item)}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.itemTitulo}>{item.nome}</Text>
                  {!!detalhes && <Text style={styles.itemSub}>{detalhes}</Text>}
                </View>
                <Ionicons name="information-circle-outline" size={22} color={cores.textoClaro} />
              </Pressable>
            );
          }}
        />
      )}

      {/* Detalhes do município (aparece por cima da lista) */}
      <Modal visible={!!aberto} animationType="slide" transparent onRequestClose={() => setAberto(null)}>
        <Pressable style={styles.fundoModal} onPress={() => setAberto(null)}>
          <Pressable style={styles.folha} onPress={() => {}}>
            {aberto && (
              <>
                <Text style={styles.folhaTitulo}>{aberto.nome}</Text>
                <Text style={styles.sub}>
                  {escolhido?.nome} ({escolhido?.sigla}) · Região {escolhido?.regiao.nome}
                </Text>
                <ScrollView style={{ marginVertical: 12 }}>
                  <DetalhesMunicipio municipio={aberto} censo={censoMunicipios[aberto.id]} />
                </ScrollView>
                <Botao titulo="Fechar" secundario onPress={() => setAberto(null)} />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { padding: 16, paddingBottom: 0, gap: 2 },
  voltar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4, marginLeft: -4 },
  voltarTexto: { color: cores.azul, fontSize: 16, fontWeight: '600' },
  linhaTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  titulo: { fontSize: 24, fontWeight: '800', color: cores.texto },
  sub: { fontSize: 14, color: cores.textoClaro },
  estatisticas: { flexDirection: 'row', gap: 8, marginTop: 12 },
  busca: { ...cartao, margin: 16, marginBottom: 8, paddingVertical: 12, fontSize: 16, color: cores.texto },
  opcoes: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 4 },
  item: { ...cartao, flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemTitulo: { fontSize: 16, fontWeight: '600', color: cores.texto },
  itemSub: { fontSize: 13, color: cores.textoClaro },
  fundoModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  folha: { backgroundColor: cores.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  folhaTitulo: { fontSize: 24, fontWeight: '800', color: cores.texto },
});